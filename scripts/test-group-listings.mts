/**
 * Checks for the open groups directory (Social phase 1, hub 8b52699996be4a81), on a fake sync bucket and a real
 * in-memory SQLite database standing in for D1 (node:sqlite). Run: npx tsx scripts/test-group-listings.mts
 *
 *  - the server's gid from a code is exactly the app's (deriveKeys in src/lib/secret-code.ts)
 *  - text cleaning, links and emails, spam words; the listing form's checks
 *  - a group's numbers from the bucket's key list; housekeeping
 *  - the routes: leader-only listing, the 30 s gap, the per-site cap (listed and under review only), hidden groups,
 *    unlisting, joining (30 different people an hour per listing; repeats don't count), reports (3 different people in
 *    7 days put it up for review; one per person whatever the day; the same reply every time)
 *  - the security review's fixes (Nov 30): new listings a day per person and the site's daily brake (with the hub's
 *    restore), ip64, the body cap while reading, pruning, the stricter text checks
 *  - the list never carries a code or a gid
 *  - (Dec 22) reporting a chat message: members only (others told to open the group again), never one's own, a whisper only by
 *    its recipient, the words only when sent, one per member per message, real errors for members (429, 404), nothing
 *    readable about the reporter stored, pruned after 90 days
 *  - the CREATE statements agree in the site, the hub and data/groups/listings.sql
 */
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { deriveKeys, newCode } from "../src/lib/secret-code";
import { cleanText, hasLinkOrEmail, publicTextProblem, SPAM_WORDS } from "../src/lib/text-guard";
import { LISTING } from "../src/lib/open-groups";
import { sha256hex, type Bucket } from "../src/lib/sync-server";
import {
  cleanListing,
  deleteListing,
  dropReason,
  getListing,
  gidFromCode,
  groupStats,
  ip64,
  pruneListings,
  readCapped,
  joinOpen,
  listOpen,
  LISTINGS_DDL,
  putListing,
  reportOpen,
  reportMessage,
  resetListingsForTests,
  traditionsFor,
  type D1,
  type D1Stmt,
  type ListingsEnv,
} from "../src/lib/group-listings-server";
import { booksOfWork, catalog, sideOfWork } from "../src/lib/catalog";

let pass = 0;
let fail = 0;
function check(name: string, ok: unknown, detail = "") {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && detail ? `  (${detail})` : ""}`);
}

/* ---- fakes ---- */

function fakeD1(): D1 & { raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  type V = null | number | bigint | string;
  type S = D1Stmt & { now(): { meta: { changes: number } } };
  const stmt = (q: string, args: unknown[] = []): S => ({
    bind: (...v: unknown[]) => stmt(q, v),
    now: () => ({ meta: { changes: Number(raw.prepare(q).run(...(args as V[])).changes) } }),
    run: async () => ({ meta: { changes: Number(raw.prepare(q).run(...(args as V[])).changes) } }),
    first: async <T,>() => (raw.prepare(q).get(...(args as V[])) ?? null) as T | null,
    all: async <T,>() => ({ results: raw.prepare(q).all(...(args as V[])) as T[] }),
  });
  return {
    raw,
    prepare: (q: string) => stmt(q),
    batch: async (s: D1Stmt[]) => {
      // (one transaction, like D1)
      // (run without yielding in between, so requests at the same moment can't interleave inside it, as in D1)
      raw.exec("BEGIN");
      try {
        const out = s.map((x) => (x as S).now());
        raw.exec("COMMIT");
        return out;
      } catch (e) {
        raw.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

type Obj = { data: ArrayBuffer; uploaded: Date; etag: string };
function fakeBucket(clock: () => number): Bucket & { store: Map<string, Obj> } {
  const store = new Map<string, Obj>();
  const meta = (key: string, o: Obj) => ({ key, httpEtag: `"${o.etag}"`, uploaded: o.uploaded, size: o.data.byteLength });
  return {
    store,
    async get(key) {
      const o = store.get(key);
      return o ? { ...meta(key, o), arrayBuffer: async () => o.data } : null;
    },
    async head(key) {
      const o = store.get(key);
      return o ? meta(key, o) : null;
    },
    async put(key, value, opts) {
      const cur = store.get(key);
      if (opts?.onlyIf?.etagMatches && (!cur || cur.etag !== opts.onlyIf.etagMatches)) return null;
      const o = { data: value, uploaded: new Date(clock()), etag: crypto.randomUUID().slice(0, 8) };
      store.set(key, o);
      return { httpEtag: `"${o.etag}"` };
    },
    async delete(key) {
      store.delete(key);
    },
    async list({ prefix, limit = 1000 }) {
      const keys = [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit);
      return { objects: keys.map((k) => ({ key: k, uploaded: store.get(k)!.uploaded, size: store.get(k)!.data.byteLength })) };
    },
  };
}

const bytes = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;
const secret = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");

let now = Date.parse("2026-11-30T15:00:00Z");
const clock = () => now;
const db = fakeD1();
const bucket = fakeBucket(clock);
const env: ListingsEnv = { SYNC: bucket, STATS_DB: db, site: "scriptures", now: clock };
resetListingsForTests();

/** A group in the bucket: a leader (and others), its details and its roles, as the app stores them. */
async function makeGroup(people = 1) {
  const code = newCode();
  const gid = (await deriveKeys(code, "group")).id;
  const keys = Array.from({ length: people }, secret);
  const ids = await Promise.all(keys.map(sha256hex));
  for (const id of ids) await bucket.put(`group/${gid}/${id}`, bytes("x".repeat(40)));
  await bucket.put(`group/${gid}/meta`, bytes("y".repeat(40)));
  await bucket.put(`group/${gid}/roles`, bytes(JSON.stringify({ owner: ids[0], mods: {}, joined: {}, at: now })));
  return { code, gid, keys, ids };
}
const req = (url: string, init: RequestInit & { ip?: string; key?: string } = {}) =>
  new Request(`https://versesacross.com${url}`, {
    ...init,
    headers: { "cf-connecting-ip": init.ip ?? "203.0.113.1", ...(init.key ? { "x-member-key": init.key } : {}), ...(init.body ? { "content-type": "application/json" } : {}) },
  });
const J = async (r: Response) => ({ status: r.status, body: (await r.json().catch(() => null)) as Record<string, unknown> | null });

const tradition = traditionsFor("scriptures")[0];
const bibleBook = booksOfWork("bible")[0];
const form = (code: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ code, name: "Psalms on Sundays", tradition, work: "bible", book: bibleBook.id, plan: "psalms-30", description: "A few psalms a week.\nEveryone welcome.", ...extra });

/* ---- 1. the gid from a code, exactly as the app works it out ---- */
for (let i = 0; i < 5; i++) {
  const code = newCode();
  const app = (await deriveKeys(code, "group")).id;
  check(`gid parity with deriveKeys (${i + 1})`, (await gidFromCode(code)) === app);
}
check("a sync code's id is not a group's", (await gidFromCode("ABCDE-FGHJK-MNPQR-STVWX-YZ012")) !== (await deriveKeys("ABCDE-FGHJK-MNPQR-STVWX-YZ012", "sync")).id);
check("not a code: null", (await gidFromCode("abcde-fghjk-mnpqr-stvwx-yz012")) === null && (await gidFromCode("ABCDEFGHJKMNPQRSTVWXYZ012")) === null && (await gidFromCode("")) === null);

/* ---- 2. cleaning ---- */
const ZW = String.fromCharCode(0x200b);
const RLO = String.fromCharCode(0x202e);
const BOM = String.fromCharCode(0xfeff);
check("hidden and direction characters removed", cleanText(`  Ann${ZW}${RLO} Evil${BOM}  `, 60) === "Ann Evil");
check("runs of spaces and line breaks made one space", cleanText("a \n\n  b\tc", 60) === "a b c");
check("lines kept (at most one blank line)", cleanText("a\n\n\n\nb  c", 280, true) === "a\n\nb c");
check("cut at whole characters (an emoji is never split)", Array.from(cleanText("🙂".repeat(70), 60)).length === 60 && cleanText("🙂".repeat(70), 60) === "🙂".repeat(60));
check("not text: empty", cleanText(42, 60) === "" && cleanText(null, 60) === "");
for (const s of ["visit example.com", "see www.example.org", "https://x.y/z", "mail me: a.b@c.io", "a [at] b [dot] com", "x (dot) com"]) check(`link or email found: ${s}`, hasLinkOrEmail(s));
for (const s of ["Read a day. In the morning we talk.", "John 3.16 and Psalm 23", "Matthew 5-7, slowly", "We meet at 7 p.m."]) check(`no link in: ${s}`, !hasLinkOrEmail(s));
check("spam words (shared with feedback)", SPAM_WORDS.test("best casino bonus") && !!publicTextProblem("cheap backlinks here", "description") && publicTextProblem("Genesis, slowly", "description") === null);
// the security review's stricter checks (listing text only; the feedback form shares SPAM_WORDS alone, unchanged)
for (const s of ["write to x dot com", "find me @psalmreader", "call 555 123 4567", "text 555-123-4567", "ｅｘａｍｐｌｅ．ｃｏｍ"]) check(`refused: ${s}`, hasLinkOrEmail(s));
for (const s of ["a dot in the margin", "Psalm 119:105", "Romans 12:1-2, 8 weeks", "2026 plan, 3 chapters"]) check(`allowed: ${s}`, !hasLinkOrEmail(s));
// the re-review (M4, M5): 9+ digits for a phone; more ways to write a web address; prose that must still pass
const ZWJ0 = String.fromCharCode(0x200d);
const VS16 = String.fromCharCode(0xfe0f);
for (const s of ["example[.]com", "example (.) org", "example [dot] net", "see example .com", "just .org", "visit site.fr", "our page.church", "learn.dev", "x.ai", `exa${ZWJ0}mple.com`, `example${VS16}.com`, "call 0044 7700 900123", "week.In the morning"])
  check(`refused: ${s.replace(/[^ -~]/g, "?")}`, hasLinkOrEmail(s));
for (const s of ["2025-2026", "2026-11-30", "19.00-20.30", "Psalms 119 120 121", "We meet at 7 p.m. on Sundays", "e.g. Genesis, i.e. the start", "St. John's church, Rev. 21", "John 3.16 and 1 Cor. 13", "Read a day. In the morning we talk."])
  check(`allowed: ${s}`, !hasLinkOrEmail(s));
// the final check's fixes: dates next to times, "@7pm", "porn" in an honest listing, spaced dots
for (const s of ["Starts 2026-12-01 19:00", "2026-12-07 7 p.m.", "07.12.2026 19.00", "Sundays @7pm", "the end. Come back on Sunday"]) check(`allowed: ${s}`, !hasLinkOrEmail(s));
for (const s of ["example . com", "example. com", "example .org", "write to x dot app", "x dot me", "find me @reader7"]) check(`refused: ${s}`, hasLinkOrEmail(s));
check("a listing may name porn honestly (accountability group); feedback's list is unchanged", publicTextProblem("Accountability group for porn addiction", "description") === null && SPAM_WORDS.test("porn") && !!publicTextProblem("best casino", "description"));
check("a missing space after a full stop says so", /space after full stops/.test(publicTextProblem("one chapter a week.In the evening", "description") ?? ""));
const MARK = String.fromCharCode(0x0301);
const zalgo = cleanText(`Zx${MARK.repeat(6)}n`, 60);
check("at most 2 combining marks on a letter", zalgo === `Zx${MARK.repeat(2)}n` && !/\p{M}{3}/u.test(zalgo));
check("NFKC first (full-width letters made plain)", cleanText("Ｐｓａｌｍｓ", 60) === "Psalms");
const ZWJ = String.fromCharCode(0x200d);
const family = `👨${ZWJ}👩${ZWJ}👧`;
check("the zero-width joiner is kept (emoji sequences)", cleanText(`Family ${family}`, 60) === `Family ${family}`);
check("cut by what a reader sees (a joined emoji is one)", cleanText(family.repeat(3), 2) === family.repeat(2));
check("form: a name with no letters or numbers refused", !cleanListing({ ...JSON.parse(form("X")), name: "🙂🙂 !!" }, "scriptures").ok && cleanListing({ ...JSON.parse(form("X")), name: "Psalms 🙂" }, "scriptures").ok);
check("form: an @handle in the description refused", !cleanListing({ ...JSON.parse(form("X")), description: "DM @someone" }, "scriptures").ok);
check("ip64: an IPv4 address written as IPv6 is the IPv4 address", ip64("::ffff:203.0.113.5") === "203.0.113.5" && ip64("::FFFF:198.51.100.7") === "198.51.100.7");
check("ip64: IPv4 as it is; IPv6 cut to its /64", ip64("203.0.113.5") === "203.0.113.5" && ip64("2001:db8:aa:bb:1:2:3:4") === "2001:db8:aa:bb::/64" && ip64("2001:db8:aa:bb::9") === "2001:db8:aa:bb::/64" && ip64("2001:DB8::1") === "2001:db8:0:0::/64");
check("form: a good listing passes", cleanListing(JSON.parse(form("X")), "scriptures").ok);
check("form: unknown tradition refused", !cleanListing({ ...JSON.parse(form("X")), tradition: "nope" }, "scriptures").ok);
const libShelf = traditionsFor("library")[0];
check("form: a Library shelf isn't a Verses Across tradition", !!libShelf && !cleanListing({ ...JSON.parse(form("X")), tradition: libShelf }, "scriptures").ok);
const litWork = catalog.works.find((w) => sideOfWork(w.id) === "library" && booksOfWork(w.id).length)!;
check("form: a Library book isn't on Verses Across", !cleanListing({ ...JSON.parse(form("X")), work: litWork.id, book: booksOfWork(litWork.id)[0].id }, "scriptures").ok);
check("form: bad plan id refused", !cleanListing({ ...JSON.parse(form("X")), plan: "../x" }, "scriptures").ok);
check("form: no book is fine", cleanListing({ ...JSON.parse(form("X")), work: null, book: null }, "scriptures").ok);
check("form: a link in the name refused", !cleanListing({ ...JSON.parse(form("X")), name: "join at example.com" }, "scriptures").ok);

/* ---- 3. a group's numbers ---- */
const A = await makeGroup(2);
let s = await groupStats(bucket, A.gid);
check("stats: members from the key list", s.members === 2 && s.owner === A.ids[0] && !!s.ownerSeen && !s.chat, JSON.stringify({ ...s, cards: [...s.cards] }));
await bucket.put(`groupchat/${A.gid}`, bytes("{}"));
s = await groupStats(bucket, A.gid);
check("stats: a chat counts (and as the last activity)", s.chat && s.lastActive === "2026-11-30");
check("housekeeping: nobody left", dropReason({ members: 0, ownerSeen: new Date(now).toISOString() }, now) === "empty");
check("housekeeping: leader's card gone", dropReason({ members: 2, ownerSeen: null }, now) === "no leader");
check("housekeeping: leader away 30 days", dropReason({ members: 2, ownerSeen: new Date(now - 31 * 86_400_000).toISOString() }, now) === "leader away");
check("housekeeping: fine", dropReason({ members: 2, ownerSeen: new Date(now).toISOString() }, now) === null);

/* ---- 4. listing a group ---- */
const PUT = (g: { gid: string }, key: string, body: string, ip?: string) => putListing(req(`/api/group/${g.gid}/listing`, { method: "PUT", key, body, ip }), g.gid, env);
let r = await J(await PUT(A, A.keys[1], form(A.code)));
check("a member who isn't the leader can't list", r.status === 403, JSON.stringify(r));
const B = await makeGroup(1);
r = await J(await PUT(A, A.keys[0], form(B.code)));
check("another group's code is refused (gid must match)", r.status === 403);
r = await J(await PUT(A, A.keys[0], form(A.code, { description: "Join us at example.com" })));
check("a link in the description is refused, with a plain reason", r.status === 400 && /web addresses/.test(String(r.body?.error)));
r = await J(await PUT(A, A.keys[0], JSON.stringify({ code: A.code, name: "x".repeat(5000) })));
check("a body over 4 KB is refused", r.status === 413);
const streamed = (n: number) =>
  new Request("https://versesacross.com/x", { method: "PUT", body: new ReadableStream({ start(c) { for (let i = 0; i < n; i++) c.enqueue(new Uint8Array(1000)); c.close(); } }), duplex: "half" } as RequestInit);
check("no content-length: refused while reading past the cap", (await readCapped(streamed(10), LISTING.bodyMax)) === null && (await readCapped(streamed(2), LISTING.bodyMax))?.length === 2000);
r = await J(await PUT(A, A.keys[0], form(A.code)));
const own = r.body?.listing as Record<string, unknown> | undefined;
check("the leader lists the group", r.status === 200 && own?.status === "listed" && own?.listed === true && own?.members === 2, JSON.stringify(r));
check("the leader's answer has no code or gid", !JSON.stringify(r.body).includes(A.code) && !JSON.stringify(r.body).includes(A.gid));
r = await J(await PUT(A, A.keys[0], form(A.code, { name: "Psalms on Saturdays" })));
check("a second save within 30 s is refused", r.status === 429);
now += 31_000;
r = await J(await PUT(A, A.keys[0], form(A.code, { name: "Psalms on Saturdays" })));
check("after 30 s the leader updates it", r.status === 200 && (r.body?.listing as { name?: string })?.name === "Psalms on Saturdays");
r = await J(await getListing(req(`/api/group/${A.gid}/listing`, { key: A.keys[1] }), A.gid, env));
check("every member sees that the group is listed", r.status === 200 && (r.body?.listing as { listed?: boolean })?.listed === true && r.body?.role === "member");
r = await J(await getListing(req(`/api/group/${A.gid}/listing`, { key: secret() }), A.gid, env));
check("someone outside the group can't ask", r.status === 403);

/* ---- 5. the directory ---- */
const list = async (q = "", ip?: string) => {
  const res = await listOpen(req(`/api/groups/open${q}`, { ip }), env);
  return { res, text: await res.clone().text(), body: (await res.json()) as { listings: Record<string, unknown>[] } };
};
const L = await list();
check("the directory lists it", L.body.listings.length === 1 && L.body.listings[0].name === "Psalms on Saturdays", L.text);
check("the directory never has a code or a gid", !L.text.includes(A.code) && !L.text.includes(A.gid) && !/"(code|gid)"/.test(L.text));
check("the directory's fields are only the public ones", Object.keys(L.body.listings[0]).sort().join() === "book,created,description,lastActive,lid,members,name,plan,tradition,work");
check("the directory is cached 60 s", L.res.headers.get("cache-control") === "public, max-age=60");
check("the public list's created is a day only", /^\d{4}-\d{2}-\d{2}$/.test(String(L.body.listings[0].created)));
check("filters: tradition", (await list(`?tradition=${tradition}`)).body.listings.length === 1 && (await list("?tradition=zzz")).body.listings.length === 0);
check("filters: book and plan", (await list(`?work=bible&book=${bibleBook.id}&plan=psalms-30`)).body.listings.length === 1 && (await list("?plan=nt-90")).body.listings.length === 0);
check("the other site doesn't see it", (await listOpen(req("/api/groups/open"), { ...env, site: "library" }).then((x) => x.json())).listings.length === 0);
const lid = String(L.body.listings[0].lid);

/* ---- 6. joining: the code only from /join, 30 an hour per listing ---- */
const J2 = async (p: Promise<Response>) => J(await p);
r = await J2(joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST" }), lid, env));
check("join gives the code", r.status === 200 && r.body?.code === A.code);
for (let i = 0; i < 5; i++) await joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST" }), lid, env);
const joins = () => (db.raw.prepare("SELECT COUNT(*) AS n FROM group_listing_joins WHERE lid = ?").get(lid) as { n: number }).n;
check("the same person asking again doesn't count twice", joins() === 1);
await joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST", ip: "2001:db8:1:2:aaaa::1" }), lid, env);
await joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST", ip: "2001:db8:1:2:bbbb::2" }), lid, env);
check("two addresses in one IPv6 /64 are one person", joins() === 2);
for (let i = 1; i < 29; i++) await joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST", ip: `198.51.100.${i}` }), lid, env);
check("30 different people counted", joins() === LISTING.joinsPerHour);
r = await J2(joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST", ip: "198.51.100.200" }), lid, env));
check("a 31st different person in an hour is refused", r.status === 429 && !JSON.stringify(r.body).includes(A.code));
r = await J2(joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST" }), lid, env));
check("someone already counted this hour still gets it", r.status === 200 && r.body?.code === A.code);
now += 40 * 60_000;
r = await J2(joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST", ip: "198.51.100.201" }), lid, env));
check("40 minutes on, still 30 in the last 60: refused", r.status === 429);
now += 21 * 60_000;
r = await J2(joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST", ip: "198.51.100.201" }), lid, env));
check("61 minutes on (a sliding window): a new person is let in", r.status === 200);
now += 3600_000;
r = await J2(joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST" }), lid, env));
check("the next hour it works again", r.status === 200 && r.body?.code === A.code);
r = await J2(joinOpen(req("/api/groups/open/0123456789abcdef/join", { method: "POST" }), "0123456789abcdef", env));
check("an unknown listing: 404", r.status === 404);
check("a bad listing id: 404", (await joinOpen(req("/api/groups/open/x/join", { method: "POST" }), "../x", env)).status === 404);
// a full group isn't shown or joined
db.raw.prepare("UPDATE group_listings SET members = 50, stats_at = ? WHERE lid = ?").run(new Date(now).toISOString(), lid);
check("a full group isn't listed", (await list()).body.listings.length === 0);
check("a full group can't be joined", (await joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST" }), lid, env)).status === 404);
db.raw.prepare("UPDATE group_listings SET stats_at = NULL WHERE lid = ?").run(lid);
check("a stale count is worked out again from the bucket", (await list()).body.listings[0]?.members === 2);

/* ---- 7. reports ---- */
const report = (ip: string, body: Record<string, unknown>) => J2(reportOpen(req(`/api/groups/open/${lid}/report`, { method: "POST", ip, body: JSON.stringify({ reason: "spam", note: "ads", openMs: 9000, ...body }) }), lid, env));
const count = () => db.raw.prepare("SELECT COUNT(*) AS n FROM group_listing_reports").get() as { n: number };
r = await report("192.0.2.1", { website: "http://bot" });
check("honeypot: same reply, nothing saved", r.status === 200 && r.body?.ok === true && count().n === 0);
r = await report("192.0.2.1", { openMs: 300 });
check("sent too fast: same reply, nothing saved", r.status === 200 && count().n === 0);
r = await report("192.0.2.1", { openMs: undefined });
check("openMs missing: same reply, nothing saved", r.status === 200 && count().n === 0);
r = await report("192.0.2.1", { openMs: "9000" });
check("openMs not a number: nothing saved", count().n === 0);
await report("192.0.2.1", {});
await report("192.0.2.1", { reason: "offensive" });
check("one report per person per listing", count().n === 1);
let dupIgnored = false;
try {
  db.raw.prepare("INSERT INTO group_listing_reports (id, lid, received, reason, note, who, status) SELECT 'dup', lid, received, reason, note, who, status FROM group_listing_reports LIMIT 1").run();
} catch {
  dupIgnored = true;
}
check("the database itself refuses a second report from the same person (unique lid, who)", dupIgnored);
now += 86_400_000;
await report("192.0.2.1", {});
check("the same person on another day still counts once (no day in who)", count().n === 1);
const row = db.raw.prepare("SELECT who, note FROM group_listing_reports").get() as { who: string; note: string };
check("no IP stored (who is a 64-hex hash)", /^[a-f0-9]{64}$/.test(row.who) && !JSON.stringify(row).includes("192.0.2.1"));
await report("2001:db8:9:9::1", { reason: "bogus-reason" });
await report("2001:db8:9:9::2", {});
check("one IPv6 /64 is one reporter", count().n === 2);
check("an unknown reason counts as other", (db.raw.prepare("SELECT reason FROM group_listing_reports ORDER BY received DESC, rowid DESC LIMIT 1").get() as { reason: string }).reason === "other");
check("two people: still listed", (await list()).body.listings.length === 1);
r = await report("192.0.2.3", {});
check("three different people in 7 days: up for review, out of the list", r.body?.ok === true && (await list()).body.listings.length === 0);
await report("192.0.2.4", {});
check("a listing under review takes no more reports", count().n === 3);
check("under review: no code from /join", (await joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST" }), lid, env)).status === 404);
r = await J2(reportOpen(req("/api/groups/open/0123456789abcdef/report", { method: "POST", body: "{}" }), "0123456789abcdef", env));
check("an unknown listing: the same reply", r.status === 200 && r.body?.ok === true);
r = await J(await getListing(req(`/api/group/${A.gid}/listing`, { key: A.keys[0] }), A.gid, env));
check("the leader sees it's under review", (r.body?.listing as { status?: string })?.status === "review" && r.body?.role === "owner");

/* ---- 8. unlisting and hidden ---- */
r = await J(await deleteListing(req(`/api/group/${A.gid}/listing`, { method: "DELETE", key: A.keys[1] }), A.gid, env));
check("a plain member can't unlist", r.status === 403);
await bucket.put(`group/${A.gid}/roles`, bytes(JSON.stringify({ owner: A.ids[0], mods: { [A.ids[1]]: now }, joined: {}, at: now })));
r = await J(await deleteListing(req(`/api/group/${A.gid}/listing`, { method: "DELETE", key: A.keys[1] }), A.gid, env));
const kept = db.raw.prepare("SELECT code, status FROM group_listings WHERE gid = ?").get(A.gid) as { code: string | null; status: string } | undefined;
check("a co-leader unlists; a reported listing is kept without its code", r.status === 200 && !!kept && kept.code === null && kept.status === "review");
db.raw.prepare("UPDATE group_listings SET status = 'hidden' WHERE gid = ?").run(A.gid);
now += 60_000;
r = await J(await PUT(A, A.keys[0], form(A.code)));
check("a hidden group can't be listed again", r.status === 409);
// an unreported listing goes entirely when unlisted
const C = await makeGroup(1);
r = await J(await PUT(C, C.keys[0], form(C.code, { name: "Gospel of John" }), "203.0.113.2"));
check("a fresh one-person group lists", r.status === 200);
r = await J(await deleteListing(req(`/api/group/${C.gid}/listing`, { method: "DELETE", key: C.keys[0] }), C.gid, env));
check("the leader unlists: the row (and its code) is gone", r.status === 200 && !db.raw.prepare("SELECT lid FROM group_listings WHERE gid = ?").get(C.gid));

/* ---- 9. housekeeping in the list ---- */
const D = await makeGroup(2);
r = await J(await PUT(D, D.keys[0], form(D.code, { name: "Leaving soon" }), "203.0.113.3"));
await db.prepare("INSERT INTO group_listing_reports (id, lid, received, reason, note, who, status) SELECT 'rD', lid, ?, 'spam', '', 'w', 'new' FROM group_listings WHERE gid = ?").bind(new Date(now).toISOString(), D.gid).run();
check("another group lists", r.status === 200 && (await list()).body.listings.some((x) => x.name === "Leaving soon"));
await bucket.delete(`group/${D.gid}/${D.ids[0]}`); // the leader left
now += 2 * 3600_000;
check("leader left: gone from the list at the next refresh", !(await list()).body.listings.some((x) => x.name === "Leaving soon") && !db.raw.prepare("SELECT lid FROM group_listings WHERE gid = ?").get(D.gid));
check("its reports went with it", !db.raw.prepare("SELECT id FROM group_listing_reports WHERE id = 'rD'").get());
db.raw.prepare("INSERT INTO group_listing_reports (id, lid, received, reason, note, who, status) VALUES ('old', 'x', ?, 'spam', '', 'w', 'new')").run(new Date(now - 91 * 86_400_000).toISOString());
await pruneListings(db, now);
check("reports over 90 days old are pruned", !db.raw.prepare("SELECT id FROM group_listing_reports WHERE id = 'old'").get() && count().n >= 3);

/* ---- 9b. floods: new listings a day per person, and the site's daily brake ---- */
const flood = [await makeGroup(1), await makeGroup(1), await makeGroup(1), await makeGroup(1)];
const st = [];
for (const g of flood) st.push((await J(await PUT(g, g.keys[0], form(g.code, { name: "Flood" }), "2001:db8:77:1::1"))).status);
check(`one person: ${LISTING.newPerDay} new listings a day, then refused`, st.slice(0, 3).every((x) => x === 200) && st[3] === 429, JSON.stringify(st));
r = await J(await PUT(flood[3], flood[3].keys[0], form(flood[3].code, { name: "Flood" }), "2001:db8:77:1:ffff::9"));
check("the same person from another address in their /64 is still refused", r.status === 429);
now += 86_400_000;
r = await J(await PUT(flood[3], flood[3].keys[0], form(flood[3].code, { name: "Flood" }), "2001:db8:77:1::1"));
check("the next day they can list again", r.status === 200);
const creator = db.raw.prepare("SELECT creator FROM group_listings WHERE gid = ?").get(flood[3].gid) as { creator: string | null };
const creates = db.raw.prepare("SELECT creator FROM group_listing_creates").all() as { creator: string }[];
check("the listing keeps no creator; the day's count keeps only a hash", creator.creator === null && creates.length > 0 && creates.every((c) => /^[a-f0-9]{64}$/.test(c.creator)));
// HIGH: ten saves at the same moment from one person (ten groups): the day's limit holds inside the insert
const burst = await Promise.all(Array.from({ length: 10 }, () => makeGroup(1)));
const burstStatus = await Promise.all(burst.map(async (g) => (await PUT(g, g.keys[0], form(g.code, { name: "Burst" }), "203.0.113.77")).status));
check(`10 saves at once from one person: exactly ${LISTING.newPerDay} listed`, burstStatus.filter((x) => x === 200).length === LISTING.newPerDay && burstStatus.filter((x) => x === 429).length === 10 - LISTING.newPerDay, JSON.stringify(burstStatus));
// the day's count is per site: the same person may list on the other site
const libEnv = { ...env, site: "library" as const };
const lg = await makeGroup(1);
r = await J(await putListing(req(`/api/group/${lg.gid}/listing`, { method: "PUT", key: lg.keys[0], ip: "203.0.113.77", body: JSON.stringify({ code: lg.code, name: "Novels", tradition: traditionsFor("library")[0], description: "" }) }), lg.gid, libEnv));
check("the day's count is per site (creator, site, day)", r.status === 200, JSON.stringify(r));
// the site's brake: past LISTING.siteNewPerDay new listings today, new ones wait for the team
const day = new Date(now).toISOString().slice(0, 10);
db.raw.prepare("INSERT INTO group_listing_creates (creator, site, day, n) VALUES ('busy', 'scriptures', ?, ?)").run(day, LISTING.siteNewPerDay);
const F = await makeGroup(1);
r = await J(await PUT(F, F.keys[0], form(F.code, { name: "After the brake" }), "203.0.113.50"));
check("past the day's brake: listed as under review, not in the list", r.status === 200 && (r.body?.listing as { status?: string })?.status === "review" && !(await list()).body.listings.some((x) => x.name === "After the brake"));
const fl = db.raw.prepare("SELECT lid, code FROM group_listings WHERE gid = ?").get(F.gid) as { lid: string; code: string };
check("a held-back listing keeps its code", fl.code === F.code);
// the hub's own restore statement (hub/src/index.ts decideListing), run on this database
const hubText = readFileSync(new URL("../hub/src/index.ts", import.meta.url), "utf8");
const restoreSql = /"(UPDATE group_listings SET status = 'listed', reports = 0[^"]*status IN \('hidden', 'review'\))"/.exec(hubText)?.[1];
check("found the hub's restore statement", !!restoreSql);
if (restoreSql) db.raw.prepare(restoreSql).run("ok", "team", new Date(now).toISOString(), new Date(now).toISOString(), fl.lid);
const restoredOk = (await list()).body.listings.some((x) => x.name === "After the brake");
const modAt = () => (db.raw.prepare("SELECT mod_at FROM group_listings WHERE lid = ?").get(fl.lid) as { mod_at: string | null }).mod_at;
// M2: a listing the team restored is only flagged by later reports, not taken out again
for (const ip of ["192.0.2.71", "192.0.2.72", "192.0.2.73"])
  await reportOpen(req(`/api/groups/open/${fl.lid}/report`, { method: "POST", ip, body: JSON.stringify({ reason: "spam", note: "", openMs: 9000 }) }), fl.lid, env);
const flRow = () => db.raw.prepare("SELECT status, reports FROM group_listings WHERE lid = ?").get(fl.lid) as { status: string; reports: number };
check("a team-restored listing: reports flag it, it stays listed", flRow().status === "listed" && flRow().reports === 3, JSON.stringify(flRow()));
// the leader saves the same words again: the team's decision stands; new words: it's cleared, so reports count again
now += 31_000;
const kept1 = (await PUT(F, F.keys[0], form(F.code, { name: "After the brake" }), "203.0.113.50")).status === 200 && modAt() !== null;
now += 31_000;
const cleared = (await PUT(F, F.keys[0], form(F.code, { name: "After the brake", description: "New words" }), "203.0.113.50")).status === 200 && modAt() === null;
check("same words keep the team's decision; new words clear it (mod_at)", kept1 && cleared);
db.raw.prepare("DELETE FROM group_listing_creates WHERE creator = 'busy'").run();
// M2: at most LISTING.autoReviewsPerDay automatic reviews a site a day; past that, reports only flag
const today = new Date(now).toISOString().slice(0, 10);
const insAuto = db.raw.prepare("INSERT INTO group_listings (lid, gid, site, name, tradition, created, updated, status, auto_review) VALUES (?, ?, 'scriptures', 'x', 'y', 'z', 'z', 'hidden', ?)");
for (let i = 0; i < LISTING.autoReviewsPerDay; i++) insAuto.run(`a${String(i).padStart(15, "0")}`, `auto${i}`, today);
const G = await makeGroup(1);
r = await J(await PUT(G, G.keys[0], form(G.code, { name: "Many reports" }), "203.0.113.80"));
const gl = String((r.body?.listing as { lid?: string })?.lid);
for (const ip of ["192.0.2.81", "192.0.2.82", "192.0.2.83"])
  await reportOpen(req(`/api/groups/open/${gl}/report`, { method: "POST", ip, body: JSON.stringify({ reason: "spam", note: "", openMs: 9000 }) }), gl, env);
const gRow = db.raw.prepare("SELECT status, reports FROM group_listings WHERE lid = ?").get(gl) as { status: string; reports: number };
check(`past ${LISTING.autoReviewsPerDay} automatic reviews today: only flagged`, r.status === 200 && gRow.status === "listed" && gRow.reports === 3, JSON.stringify(gRow));
db.raw.prepare("DELETE FROM group_listings WHERE gid LIKE 'auto%'").run();
// M1: past the day's brake, once LISTING.reviewQueueMax are waiting on the site, new listings are refused
db.raw.prepare("INSERT INTO group_listing_creates (creator, site, day, n) VALUES ('busy', 'scriptures', ?, ?)").run(today, LISTING.siteNewPerDay);
const waiting = (db.raw.prepare("SELECT COUNT(*) AS n FROM group_listings WHERE site = 'scriptures' AND status = 'review'").get() as { n: number }).n;
const insQ = db.raw.prepare("INSERT INTO group_listings (lid, gid, site, name, tradition, created, updated, status) VALUES (?, ?, 'scriptures', 'x', 'y', 'z', 'z', 'review')");
for (let i = waiting; i < LISTING.reviewQueueMax; i++) insQ.run(`q${String(i).padStart(15, "0")}`, `queue${i}`);
const Hq = await makeGroup(1);
r = await J(await PUT(Hq, Hq.keys[0], form(Hq.code, { name: "Queue full" }), "203.0.113.90"));
check(`past the brake with ${LISTING.reviewQueueMax} waiting: refused (429)`, r.status === 429, JSON.stringify(r));
db.raw.prepare("DELETE FROM group_listings WHERE gid LIKE 'queue%'").run();
db.raw.prepare("DELETE FROM group_listing_creates WHERE creator = 'busy'").run();
// LOW: after old reports are pruned, each listing's open-report count is worked out again
db.raw.prepare("UPDATE group_listing_reports SET received = ? WHERE lid = ?").run(new Date(now - 100 * 86_400_000).toISOString(), gl);
await pruneListings(db, now);
check("pruning old reports recounts the listing's reports", (db.raw.prepare("SELECT reports FROM group_listings WHERE lid = ?").get(gl) as { reports: number }).reports === 0);
check("restored by the team: in the list, and Join gives its code", restoredOk && (await J2(joinOpen(req(`/api/groups/open/${fl.lid}/join`, { method: "POST" }), fl.lid, env))).body?.code === F.code);

/* ---- 10. the per-site cap ---- */
const ins = db.raw.prepare("INSERT INTO group_listings (lid, gid, site, name, tradition, created, updated) VALUES (?, ?, 'scriptures', 'x', 'y', 'z', 'z')");
const have = (db.raw.prepare("SELECT COUNT(*) AS n FROM group_listings WHERE site = 'scriptures' AND status IN ('listed', 'review')").get() as { n: number }).n;
for (let i = have; i < 1000; i++) ins.run(`f${String(i).padStart(15, "0")}`, `fake${i}`);
const E = await makeGroup(1);
r = await J(await PUT(E, E.keys[0], form(E.code), "203.0.113.60"));
check("the 1,001st listing on a site is refused", r.status === 503, JSON.stringify(r));
db.raw.prepare("UPDATE group_listings SET status = 'hidden' WHERE gid LIKE 'fake%'").run();
r = await J(await PUT(E, E.keys[0], form(E.code), "203.0.113.61"));
check("the cap counts listed and under review only (hidden ones don't)", r.status === 200);

/* ---- 10b. reporting a chat message (Dec 22, safety in groups) ---- */
{
  const G = await makeGroup(3);
  const [owner, other, third] = G.ids;
  const ct = "Q".repeat(40);
  const log = {
    v: 1,
    msgs: [
      { id: "aaaaaaaa-111", from: other, at: now, ct },
      { id: "bbbbbbbb-222", from: other, to: third, at: now, ct: "W".repeat(40) },
      { id: "cccccccc-333", from: owner, at: now, ct: "R".repeat(40) },
    ],
  };
  await bucket.put(`groupchat/${G.gid}`, bytes(JSON.stringify(log)));
  const rows = () => db.raw.prepare("SELECT * FROM group_message_reports WHERE gid = ? ORDER BY received, id").all(G.gid) as Record<string, unknown>[];
  const send = (key: string, body: Record<string, unknown>, ip = "198.51.100.7", e: ListingsEnv = env) =>
    reportMessage(req(`/api/group/${G.gid}/chat/report`, { method: "POST", ip, key, body: JSON.stringify({ reason: "harassment", note: "", ...body }) }), G.gid, e).then(J);
  let x = await send(G.keys[0], { msg: "aaaaaaaa-111", text: "you are awful", note: "again tonight" });
  check("message report: stored, and the reply says so", x.status === 200 && x.body?.ok === true && x.body?.stored === true);
  let all = rows();
  check("message report: stored with the words sent", all.length === 1 && all[0].text === "you are awful" && all[0].note === "again tonight" && all[0].reason === "harassment" && all[0].whisper === 0);
  check("message report: a hash of the sealed message, not the reporter", all[0].ct_hash === (await sha256hex(ct)) && !JSON.stringify(all[0]).includes(owner) && !JSON.stringify(all[0]).includes(G.keys[0]) && !JSON.stringify(all[0]).includes("198.51.100.7"));
  x = await send(G.keys[0], { msg: "aaaaaaaa-111", reason: "spam" }, "198.51.100.99");
  check("message report: one per member per message, from any network (a repeat still gets a thank-you)", rows().length === 1 && x.status === 200 && x.body?.stored === false);
  check("message report: who is the member's salted hash, not the network's", typeof all[0].who === "string" && all[0].who !== (await sha256hex(owner)));
  x = await send(G.keys[0], { msg: "cccccccc-333" });
  check("message report: not one's own message (said plainly)", rows().length === 1 && x.status === 403);
  x = await send(G.keys[0], { msg: "bbbbbbbb-222" }, "198.51.100.8");
  check("message report: a whisper only by the one it was sent to", rows().length === 1 && x.status === 403);
  await send(G.keys[2], { msg: "bbbbbbbb-222", reason: "nonsense" }, "198.51.100.9");
  all = rows();
    const w = all.find((r) => r.msg === "bbbbbbbb-222");
  check("message report: the whisper's recipient can, without the words; an unknown reason is 'other'", all.length === 2 && w?.whisper === 1 && w?.text === null && w?.reason === "other");
  x = await send(secret(), { msg: "aaaaaaaa-111" }, "198.51.100.10");
  check("message report: someone outside the group (or a lapsed card) is told to open the group again; nothing stored", rows().length === 2 && x.status === 403 && /Open the group again/.test(String(x.body?.error)));
  await send(G.keys[1], { msg: "aaaaaaaa-111" }, "198.51.100.11");
  x = await send(G.keys[2], { msg: "dddddddd-444" }, "198.51.100.13");
  check("message report: a message no longer in the log is said plainly", x.status === 404 && /no longer in the chat/.test(String(x.body?.error)));
  x = await send(G.keys[2], { msg: "../../x" }, "198.51.100.14");
  check("message report: only messages in the log", rows().length === 2 && x.status === 404);
  const busy: ListingsEnv = { ...env, DIRECTORY_LIMIT: { limit: async () => ({ success: false }) } };
  x = await send(G.keys[2], { msg: "aaaaaaaa-111" }, "198.51.100.16", busy);
  check("message report: too many is said plainly (429), nothing stored", x.status === 429 && /Too many reports/.test(String(x.body?.error)) && rows().length === 2);
  x = await send(secret(), { msg: "aaaaaaaa-111" }, "198.51.100.17", busy);
  check("message report: the network's limit comes first, for everyone", x.status === 429);
  await send(G.keys[2], { msg: "aaaaaaaa-111", text: "  " }, "198.51.100.15");
  check("message report: blank words count as none", rows().length === 3 && rows().filter((r) => r.msg === "aaaaaaaa-111" && r.text === null).length === 1);
  await pruneListings(db, now + (LISTING.reportKeepDays + 1) * 86_400_000);
  check("message report: gone after the keep days", rows().length === 0);
}

/* ---- 10c. (Dec 23) someone removed from the group can still report (Fable): their card is gone, they still read ---- */
{
  const G = await makeGroup(3);
  const [owner, other, removed] = G.ids;
  const log = {
    v: 1,
    msgs: [
      { id: "eeeeeeee-111", from: other, at: now, ct: "Q".repeat(40) },
      { id: "eeeeeeee-222", from: other, to: owner, at: now, ct: "W".repeat(40) },
      { id: "eeeeeeee-333", from: removed, at: now, ct: "R".repeat(40) },
      { id: "eeeeeeee-444", from: other, to: removed, at: now, ct: "S".repeat(40) },
    ],
  };
  await bucket.put(`groupchat/${G.gid}`, bytes(JSON.stringify(log)));
  await bucket.delete(`group/${G.gid}/${removed}`);
  await bucket.put(`group/${G.gid}/roles`, bytes(JSON.stringify({ owner, mods: {}, joined: {}, at: now, removed: { [removed]: now } })));
  const rows = () => db.raw.prepare("SELECT * FROM group_message_reports WHERE gid = ?").all(G.gid) as Record<string, unknown>[];
  const send = (key: string, msg: string, ip: string, e: ListingsEnv = env) =>
    reportMessage(req(`/api/group/${G.gid}/chat/report`, { method: "POST", ip, key, body: JSON.stringify({ reason: "harassment", note: "", msg }) }), G.gid, e).then(J);
  let x = await send(G.keys[2], "eeeeeeee-111", "198.51.100.40");
  check("removed member: can report a message (card gone, on the removed list)", x.status === 200 && x.body?.stored === true && rows().length === 1);
  x = await send(G.keys[2], "eeeeeeee-111", "198.51.100.41");
  check("removed member: still one report per message", x.status === 200 && x.body?.stored === false && rows().length === 1);
  x = await send(G.keys[2], "eeeeeeee-333", "198.51.100.42");
  check("removed member: never their own message", x.status === 403 && rows().length === 1);
  x = await send(G.keys[2], "eeeeeeee-222", "198.51.100.43");
  check("removed member: not a whisper to someone else", x.status === 403 && rows().length === 1);
  x = await send(G.keys[2], "eeeeeeee-444", "198.51.100.44");
  check("removed member: a whisper sent to them, yes", x.status === 200 && rows().length === 2);
  const busy: ListingsEnv = { ...env, DIRECTORY_LIMIT: { limit: async () => ({ success: false }) } };
  x = await send(G.keys[2], "eeeeeeee-111", "198.51.100.45", busy);
  check("removed member: the network's limit still comes first", x.status === 429);
  await bucket.put(`group/${G.gid}/roles`, bytes(JSON.stringify({ owner, mods: {}, joined: {}, at: now })));
  x = await send(G.keys[2], "eeeeeeee-444", "198.51.100.46");
  check("no card and not removed (left, or let back in before reopening): told to open the group again", x.status === 403 && /Open the group again/.test(String(x.body?.error)));
}

/* ---- 10d. (Dec 23, step 2; Fable) a group that moved to a new code leaves the directory ---- */
{
  now += 2 * 86_400_000; // (a fresh day: the day's listing counts start again)
  const movedRoles = (g: { ids: string[] }) => bytes(JSON.stringify({ owner: g.ids[0], mods: {}, joined: {}, at: now, moved: { at: now, n: "0".repeat(32) } }));
  const M = await makeGroup(1);
  let x = await J(await PUT(M, M.keys[0], form(M.code), "198.51.100.90"));
  const mlid = String((x.body?.listing as { lid?: string } | undefined)?.lid);
  check("moved: a group is listed first", x.status === 200 && (x.body?.listing as { listed?: boolean })?.listed === true, JSON.stringify(x.body));
  await bucket.put(`group/${M.gid}/roles`, movedRoles(M));
  x = await J(await joinOpen(req(`/api/groups/open/${mlid}/join`, { method: "POST", ip: "198.51.100.91" }), mlid, env));
  check("moved: joining from the directory is refused and hands out no code", x.status === 404 && !JSON.stringify(x.body).includes(M.code));
  check("moved: and the listing is gone", !db.raw.prepare("SELECT 1 FROM group_listings WHERE lid = ?").get(mlid));
  x = await J(await PUT(M, M.keys[0], form(M.code), "198.51.100.92"));
  check("moved: it can't be listed again under the old code", x.status === 409 && (x.body as { moved?: boolean } | null)?.moved === true);
  // the housekeeping (a stale row worked out again from the bucket) drops it too
  const N = await makeGroup(1);
  x = await J(await PUT(N, N.keys[0], form(N.code), "198.51.100.93"));
  const nlid = String((x.body?.listing as { lid?: string } | undefined)?.lid);
  check("moved: a second group is listed", x.status === 200);
  await bucket.put(`group/${N.gid}/roles`, movedRoles(N));
  db.raw.prepare("UPDATE group_listings SET stats_at = NULL WHERE lid = ?").run(nlid);
  const shown = (await listOpen(req("/api/groups/open?x=moved"), env).then((r) => r.json())) as { listings: { lid: string }[] };
  check("moved: the directory's housekeeping drops a moved group's listing", !shown.listings.some((l) => l.lid === nlid) && !db.raw.prepare("SELECT 1 FROM group_listings WHERE lid = ?").get(nlid));
  check("housekeeping: moved is a reason to drop", dropReason({ members: 2, ownerSeen: new Date(now).toISOString(), moved: true }, now) === "moved");
}

/* ---- 11. the same tables everywhere ---- */
const norm = (q: string) => q.replace(/\s+/g, " ").replace(/\s*([(),])\s*/g, "$1").trim();
const sqlFile = readFileSync(new URL("../data/groups/listings.sql", import.meta.url), "utf8")
  .replace(/--[^\n]*/g, "")
  .split(";")
  .map(norm)
  .filter(Boolean);
check("data/groups/listings.sql matches the site's statements", JSON.stringify(sqlFile) === JSON.stringify(LISTINGS_DDL.map(norm)), JSON.stringify(sqlFile).slice(0, 300));
const hubSrc = readFileSync(new URL("../hub/src/index.ts", import.meta.url), "utf8");
const hubDdl = /const LISTINGS_DDL = \[([\s\S]*?)\];/.exec(hubSrc)?.[1] ?? "";
const hubList = [...hubDdl.matchAll(/"([^"]+)"/g)].map((m) => norm(m[1]));
check("the hub's statements match the site's", JSON.stringify(hubList) === JSON.stringify(LISTINGS_DDL.map(norm)));
check("the shared switch exists (ALLOW_EXISTING_GROUPS)", /export const ALLOW_EXISTING_GROUPS = (true|false);/.test(readFileSync(new URL("../src/lib/open-groups.ts", import.meta.url), "utf8")));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
