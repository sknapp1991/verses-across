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
 *  - (Dec 23, step 4) a moved group's listing waits an hour for the leader's app, then goes; the listing follows the group
 *    to its new code (proof of both codes and both places, only the move that stood, reports kept, never a hidden one,
 *    and a group that came from a hidden one can't be listed fresh)
 *  - (Dec 29, follow-up) a taken-back message reported after reopening the chat: the member's list (GET chat/gone: who it
 *    concerns, no words or fingerprint, newest 50), a report by the record's id alone (no words), the sender's member
 *    number kept with it and pruned with it; posts capped per member an hour and per network; a report outlives eviction
 *  - (Dec 30, Fable's LOW notes) join times: those of people who left are pruned past JOINED_GONE_MAX on every roles
 *    write (never a card holder's, the owner's, a co-leader's or a removed id's); a legacy member with no join time
 *    fails closed (no records, no report by id) through pruning; a group that moves keeps each member's join time in
 *    the new group (a legacy one gets the move's time; a member whose carry never lands, their card's time)
 *  - the CREATE statements agree in the site, the hub and data/groups/listings.sql
 */
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { deriveKeys, newCode } from "../src/lib/secret-code";
import { cleanText, hasLinkOrEmail, publicTextProblem, SPAM_WORDS } from "../src/lib/text-guard";
import { LISTING } from "../src/lib/open-groups";
import { sha256hex, type Bucket } from "../src/lib/sync-server";
import {
  chatPostLimited,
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
  moveListing,
  HIDDEN_HOPS,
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
import { deleteChat, JOINED_GONE_MAX, listTakenBack, postChat, pruneJoined, putCard, putMeta, rolesAction } from "../src/lib/group-server";
import { CHAT_KEEP, CHAT_POSTS_NEW_MEMBER, CHAT_POSTS_PER_HOUR, TAKEN_BACK_LIST_MAX } from "../src/lib/open-groups";
import { followListing, keepListing, leaderFollowPlan, MOVE_RECORDS_KEY, saveMoveRecord, takeMoveRecord } from "../src/lib/group-listing-follow";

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

/* ---- 10c2. (Dec 29, Fable) a message its sender took back (a shared note) can still be reported ---- */
{
  const G = await makeGroup(3);
  const [, sender] = G.ids;
  const ct = btoa("sealed-harassing-words-" + "z".repeat(30));
  const post = async (key: string, body: Record<string, unknown>) =>
    J(await postChat(req(`/api/group/${G.gid}/chat`, { method: "POST", key, body: JSON.stringify(body) }), G.gid, bucket));
  const del = async (key: string, id: string) => J(await deleteChat(req(`/api/group/${G.gid}/chat?id=${id}`, { method: "DELETE", key }), G.gid, bucket));
  const p = await post(G.keys[1], { ct });
  const id = String((p.body?.msg as { id?: string })?.id);
  // the reader's app read it: it has the sealed bytes
  const readLog = async () => JSON.parse(new TextDecoder().decode(await (await bucket.get(`groupchat/${G.gid}`))!.arrayBuffer())) as { msgs: { id: string; ct: string }[]; gone?: Record<string, unknown>[] };
  const had = (await readLog()).msgs.find((m) => m.id === id)!.ct;
  const x0 = await del(G.keys[1], id);
  check("took back: the sender's delete works", x0.status === 200 && !(await readLog()).msgs.some((m) => m.id === id));
  const readGone = async () => ((JSON.parse(new TextDecoder().decode(await (await bucket.get(`groupchat-gone/${G.gid}`))!.arrayBuffer())) as { gone?: Record<string, unknown>[] }).gone ?? []);
  const tomb = await readGone();
  check("took back: the record is in its own object, not in the chat log", !("gone" in (await readLog())));
  check("took back: a tombstone with no content (id, sender, times, hash)", tomb.length === 1 && tomb[0].id === id && tomb[0].from === sender && tomb[0].h === (await sha256hex(ct)) && !JSON.stringify(tomb).includes(ct) && Object.keys(tomb[0]).sort().join() === "at,del,from,h,id");
  const rows = () => db.raw.prepare("SELECT * FROM group_message_reports WHERE gid = ?").all(G.gid) as Record<string, unknown>[];
  const send = (key: string, body: Record<string, unknown>, ip: string) =>
    reportMessage(req(`/api/group/${G.gid}/chat/report`, { method: "POST", ip, key, body: JSON.stringify({ reason: "harassment", note: "", msg: id, ...body }) }), G.gid, env).then(J);
  let x = await send(G.keys[2], {}, "198.51.100.60");
  check("took back: without proof it's gone (404)", x.status === 404 && rows().length === 0);
  x = await send(G.keys[2], { cth: await sha256hex("something else entirely") }, "198.51.100.61");
  check("took back: a wrong hash is refused (404)", x.status === 404 && rows().length === 0);
  x = await send(G.keys[2], { cth: await sha256hex(had), text: "the words I saw" }, "198.51.100.62");
  const r = rows();
  check("took back: the report still lands with the hash of what the reader had", x.status === 200 && x.body?.stored === true && r.length === 1 && r[0].ct_hash === (await sha256hex(ct)) && r[0].text === "the words I saw");
  x = await send(G.keys[1], { cth: await sha256hex(had) }, "198.51.100.63");
  check("took back: the sender can't report their own (it's theirs, by the tombstone)", x.status === 403 && rows().length === 1);
  // the tombstone names the sender, so moderation knows who: same as for a live message
  check("took back: the tombstone keeps the right sender", tomb[0].from === sender);
  // a whisper taken back: still only its recipient can report it
  const w = await post(G.keys[1], { ct, to: G.ids[2] });
  const wid = String((w.body?.msg as { id?: string })?.id);
  await del(G.keys[1], wid);
  x = await reportMessage(req(`/api/group/${G.gid}/chat/report`, { method: "POST", ip: "198.51.100.64", key: G.keys[0], body: JSON.stringify({ reason: "harassment", note: "", msg: wid, cth: await sha256hex(ct) }) }), G.gid, env).then(J);
  check("took back: a whisper only by the one it was sent to", x.status === 403);
  x = await reportMessage(req(`/api/group/${G.gid}/chat/report`, { method: "POST", ip: "198.51.100.65", key: G.keys[2], body: JSON.stringify({ reason: "harassment", note: "", msg: wid, cth: await sha256hex(ct) }) }), G.gid, env).then(J);
  check("took back: …and its recipient can", x.status === 200 && x.body?.stored === true);
  // after 90 days the tombstone no longer counts
  const later: ListingsEnv = { ...env, now: () => Date.now() + 91 * 86_400_000 };
  const p2 = await post(G.keys[1], { ct });
  const id2 = String((p2.body?.msg as { id?: string })?.id);
  await del(G.keys[1], id2);
  x = await reportMessage(req(`/api/group/${G.gid}/chat/report`, { method: "POST", ip: "198.51.100.66", key: G.keys[0], body: JSON.stringify({ reason: "harassment", note: "", msg: id2, cth: await sha256hex(ct) }) }), G.gid, later).then(J);
  check("took back: after 90 days its tombstone is gone too (404)", x.status === 404);
  // the next take-back prunes records older than 90 days; fresh ones stay
  await bucket.put(`groupchat-gone/${G.gid}`, bytes(JSON.stringify({ v: 1, gone: [...(await readGone()), { id: "ffffffff-old", from: sender, at: 1, h: "0".repeat(64), del: Date.now() - 91 * 86_400_000 }] })));
  const p3 = await post(G.keys[0], { ct });
  await del(G.keys[0], String((p3.body?.msg as { id?: string })?.id));
  const after = await readGone();
  check("took back: old records are pruned at the next take-back, fresh ones kept", !after.some((t) => t.id === "ffffffff-old") && after.some((t) => t.id === id));
}

/* ---- 10c3. (Dec 29, Fable follow-up) a taken-back message, reported after the chat was closed and reopened ---- */
{
  const G = await makeGroup(4);
  const [owner, sender, reader, late] = G.ids;
  const ct = btoa("sealed-words-" + "k".repeat(30));
  const post = async (key: string, body: Record<string, unknown>) =>
    String(((await J(await postChat(req(`/api/group/${G.gid}/chat`, { method: "POST", key, body: JSON.stringify(body) }), G.gid, bucket))).body?.msg as { id?: string })?.id);
  const del = async (key: string, id: string, at = Date.now()) => J(await deleteChat(req(`/api/group/${G.gid}/chat?id=${id}`, { method: "DELETE", key }), G.gid, bucket, at));
  const list = async (key: string, at = Date.now()) => J(await listTakenBack(req(`/api/group/${G.gid}/chat/gone`, { key }), G.gid, bucket, at));
  const goneOf = (x: { body: Record<string, unknown> | null }) => (x.body?.gone ?? []) as Record<string, unknown>[];
  const T = Date.now();
  // the late member joined (by the roles) after the first take-back
  await bucket.put(`group/${G.gid}/roles`, bytes(JSON.stringify({ owner, mods: {}, joined: { [owner]: 1, [sender]: 1, [reader]: 1, [late]: T + 60_000 }, at: now })));
  const m1 = await post(G.keys[1], { ct });
  const w1 = await post(G.keys[1], { ct, to: reader });
  const w2 = await post(G.keys[1], { ct, to: owner });
  await del(G.keys[1], m1, T);
  await del(G.keys[1], w1, T + 1);
  await del(G.keys[1], w2, T + 2);
  let x = await list(G.keys[2]);
  let g = goneOf(x);
  check("gone list: a member gets the take-backs that concern them, newest first", x.status === 200 && g.map((t) => t.id).join() === [w1, m1].join(), JSON.stringify(x.body));
  check("gone list: a whisper only to its recipient (marked), not someone else's", g.find((t) => t.id === w1)?.whisper === true && !g.some((t) => t.id === w2));
  check("gone list: no words and no fingerprint, only id, sender, sent and taken-back times", g.every((t) => Object.keys(t).filter((k) => k !== "whisper").sort().join() === "deletedAt,from,id,sentAt") && !JSON.stringify(x.body).includes(ct) && !JSON.stringify(x.body).includes(await sha256hex(ct)) && g[1].from === sender && g[1].deletedAt === T);
  g = goneOf(await list(G.keys[1]));
  check("gone list: never the sender's own", g.length === 0);
  g = goneOf(await list(G.keys[0]));
  check("gone list: the other whisper goes to its own recipient", g.map((t) => t.id).join() === [w2, m1].join());
  g = goneOf(await list(G.keys[3]));
  check("gone list: not to someone who joined after it was taken back", g.length === 0);
  x = await list(secret());
  check("gone list: someone not in the group is refused (403)", x.status === 403);
  x = await J(await listTakenBack(req(`/api/group/${G.gid}/chat/gone`, {}), G.gid, bucket));
  check("gone list: no key, refused", x.status === 403);
  check("gone list: after 90 days, nothing", goneOf(await list(G.keys[2], T + 91 * 86_400_000)).length === 0);

  // a report by the record's id alone
  const rows = () => db.raw.prepare("SELECT * FROM group_message_reports WHERE gid = ?").all(G.gid) as Record<string, unknown>[];
  const senders = () => db.raw.prepare("SELECT * FROM group_message_report_senders").all() as Record<string, unknown>[];
  const report = (key: string, msg: string, body: Record<string, unknown>, ip: string, e: ListingsEnv = env) =>
    reportMessage(req(`/api/group/${G.gid}/chat/report`, { method: "POST", ip, key, body: JSON.stringify({ reason: "harassment", note: "after reopening", msg, ...body }) }), G.gid, e).then(J);
  x = await report(G.keys[2], m1, {}, "198.51.100.70");
  check("by id: without rec or a hash, still gone (404)", x.status === 404 && rows().length === 0);
  x = await report(G.keys[2], m1, { rec: true, text: "words I claim" }, "198.51.100.71");
  let r = rows();
  check("by id: stored, with the record's fingerprint, and no words", x.status === 200 && x.body?.stored === true && r.length === 1 && r[0].ct_hash === (await sha256hex(ct)) && r[0].text === null && r[0].note === "after reopening", JSON.stringify(x.body));
  check("by id: the sender's member number kept with the report", senders().some((s) => s.report === r[0].id && s.sender === sender));
  x = await report(G.keys[2], m1, { rec: true }, "198.51.100.72");
  check("by id: still one report per member per message", x.status === 200 && x.body?.stored === false && rows().length === 1 && senders().filter((s) => s.report === r[0].id).length === 1);
  x = await report(G.keys[1], m1, { rec: true }, "198.51.100.73");
  check("by id: never the sender's own", x.status !== 200 && rows().length === 1);
  x = await report(G.keys[0], w1, { rec: true }, "198.51.100.74");
  check("by id: a whisper not to them can't be reported", x.status !== 200 && rows().length === 1);
  x = await report(G.keys[2], w1, { rec: true }, "198.51.100.75");
  check("by id: a whisper's recipient can", x.status === 200 && x.body?.stored === true && rows().find((q) => q.msg === w1)?.whisper === 1);
  x = await report(G.keys[3], m1, { rec: true }, "198.51.100.76");
  check("by id: not someone who joined after it was taken back", x.status !== 200 && rows().length === 2);
  x = await report(G.keys[0], m1, { rec: true }, "198.51.100.77", { ...env, now: () => T + 91 * 86_400_000 });
  check("by id: after 90 days the record is gone (404)", x.status === 404);
  // the proof-by-hash path keeps the sender too
  x = await report(G.keys[0], m1, { cth: await sha256hex(ct) }, "198.51.100.78");
  r = rows();
  const m1Rows = r.filter((q) => q.msg === m1);
  check("by hash: a taken-back message's report keeps the sender too", x.status === 200 && x.body?.stored === true && m1Rows.length === 2 && m1Rows.every((q) => senders().some((s) => s.report === q.id && s.sender === sender)));
  // a message still in the chat: no sender row
  const live = await post(G.keys[1], { ct });
  x = await report(G.keys[2], live, {}, "198.51.100.79");
  const liveRow = rows().find((q) => q.msg === live);
  check("a message still in the chat: no sender kept (as before)", x.status === 200 && !!liveRow && !senders().some((s) => s.report === liveRow.id));
  const before = senders().length;
  await pruneListings(db, now + (LISTING.reportKeepDays + 1) * 86_400_000);
  check("the sender rows go with their reports", rows().length === 0 && senders().length < before && !senders().some((s) => [m1, w1].includes(String(s.report))));
  // at most 50, newest first
  const G2 = await makeGroup(2);
  await bucket.put(`group/${G2.gid}/roles`, bytes(JSON.stringify({ owner: G2.ids[0], mods: {}, joined: { [G2.ids[0]]: 1, [G2.ids[1]]: 1 }, at: now })));
  await bucket.put(`groupchat-gone/${G2.gid}`, bytes(JSON.stringify({ v: 1, gone: Array.from({ length: 70 }, (_, i) => ({ id: `abcdef${String(i).padStart(2, "0")}`, from: G2.ids[0], at: T - 1000, h: "0".repeat(64), del: T + i })) })));
  g = goneOf(await J(await listTakenBack(req(`/api/group/${G2.gid}/chat/gone`, { key: G2.keys[1] }), G2.gid, bucket, T + 100)));
  check(`gone list: at most ${TAKEN_BACK_LIST_MAX}, the newest`, g.length === TAKEN_BACK_LIST_MAX && g[0].id === "abcdef69" && g[49].id === "abcdef20");
  // a removed member still gets the list (they still read and may report)
  await bucket.delete(`group/${G2.gid}/${G2.ids[1]}`);
  x = await J(await listTakenBack(req(`/api/group/${G2.gid}/chat/gone`, { key: G2.keys[1] }), G2.gid, bucket, T + 100));
  check("gone list: no card and not removed: refused", x.status === 403);
  await bucket.put(`group/${G2.gid}/roles`, bytes(JSON.stringify({ owner: G2.ids[0], mods: {}, joined: { [G2.ids[0]]: 1, [G2.ids[1]]: 1 }, at: now, removed: { [G2.ids[1]]: now } })));
  x = await J(await listTakenBack(req(`/api/group/${G2.gid}/chat/gone`, { key: G2.keys[1] }), G2.gid, bucket, T + 100));
  check("gone list: a removed member still gets it", x.status === 200 && goneOf(x).length === TAKEN_BACK_LIST_MAX);
  const chatRoute = readFileSync(new URL("../src/app/api/group/[gid]/chat/route.ts", import.meta.url), "utf8");
  check("the chat GET (every poll) never opens the records' object", !/readTombstones|groupchat-gone|goneKey/.test(chatRoute));
}

/* ---- 10c4. (Dec 29, Fable follow-up) posts per member an hour, and per network; a filed report outlives eviction ---- */
{
  const G = await makeGroup(3);
  const ct = btoa("p".repeat(40));
  const T = Date.now();
  // members of long standing (the new-member cap is tested below)
  const flooders = Array.from({ length: 6 }, secret);
  const fids = await Promise.all(flooders.map(sha256hex));
  await bucket.put(`group/${G.gid}/roles`, bytes(JSON.stringify({ owner: G.ids[0], mods: {}, joined: Object.fromEntries([...G.ids, ...fids].map((id) => [id, 1])), at: now })));
  const say = async (key: string, at: number) => J(await postChat(req(`/api/group/${G.gid}/chat`, { method: "POST", key, body: JSON.stringify({ ct }) }), G.gid, bucket, at));
  const codes: number[] = [];
  for (let i = 0; i <= CHAT_POSTS_PER_HOUR; i++) codes.push((await say(G.keys[1], T + i * 1000)).status);
  const msgs = async () => (JSON.parse(new TextDecoder().decode(await (await bucket.get(`groupchat/${G.gid}`))!.arrayBuffer())) as { msgs: { id: string; from: string }[] }).msgs;
  const last = await J(await postChat(req(`/api/group/${G.gid}/chat`, { method: "POST", key: G.keys[1], body: JSON.stringify({ ct }) }), G.gid, bucket, T + 61_000));
  check(`posts: ${CHAT_POSTS_PER_HOUR} in an hour are fine, the next is refused (429) with a plain message`, codes.slice(0, CHAT_POSTS_PER_HOUR).every((c) => c === 200) && codes[CHAT_POSTS_PER_HOUR] === 429 && last.status === 429 && /in the last hour/.test(String(last.body?.error)), codes.join());
  check("posts: …and nothing refused was added", (await msgs()).filter((m) => m.from === G.ids[1]).length === CHAT_POSTS_PER_HOUR);
  check("posts: someone else in the group isn't held up", (await say(G.keys[2], T + 62_000)).status === 200);
  check("posts: an hour after the first, one more is allowed", (await say(G.keys[1], T + 3_600_000 + 1000)).status === 200);
  // per network: the route's helper on the directory's limiter (20 a minute), under its own key
  const seen: string[] = [];
  const lim = { limit: async ({ key }: { key: string }) => (seen.push(key), { success: seen.filter((k) => k === key).length <= 20 }) };
  const res: boolean[] = [];
  for (let i = 0; i < 21; i++) res.push(await chatPostLimited(req(`/api/group/${G.gid}/chat`, { method: "POST", ip: "198.51.100.90" }), { DIRECTORY_LIMIT: lim }));
  check("posts per network: 20 pass, the 21st is limited", res.slice(0, 20).every((v) => !v) && res[20] === true);
  check("posts per network: its own key, one per network", seen[0].startsWith("chatpost:") && new Set(seen).size === 1);
  const routeSrc = readFileSync(new URL("../src/app/api/group/[gid]/chat/route.ts", import.meta.url), "utf8");
  check("the POST route checks the network before posting", /chatPostLimited\(request, listingsEnv\(\)\)[\s\S]*return postChat/.test(routeSrc));
  // a report already filed keeps its own copy when its message is pushed out of the 300
  const target = (await msgs()).find((m) => m.from === G.ids[1])!.id;
  const rep = await reportMessage(req(`/api/group/${G.gid}/chat/report`, { method: "POST", ip: "198.51.100.91", key: G.keys[0], body: JSON.stringify({ reason: "spam", note: "", msg: target, text: "the junk" }) }), G.gid, env).then(J);
  for (const k of flooders) await bucket.put(`group/${G.gid}/${await sha256hex(k)}`, bytes("x".repeat(40)));
  let t = T + 2 * 3_600_000;
  for (const k of flooders) for (let i = 0; i < CHAT_POSTS_PER_HOUR; i++) await say(k, t++);
  const after = await msgs();
  const row = db.raw.prepare("SELECT * FROM group_message_reports WHERE gid = ? AND msg = ?").get(G.gid, target) as Record<string, unknown> | undefined;
  check("eviction: the log still keeps 300, the reported message pushed out", after.length === CHAT_KEEP && !after.some((m) => m.id === target));
  check("eviction: the report already filed keeps its own copy (fingerprint, the ticked words)", rep.status === 200 && row?.ct_hash === (await sha256hex(ct)) && row?.text === "the junk");
}

/* ---- 10c5. (Fable, Dec 29, review of the follow-up) join times: a lost race, a claim, new members ---- */
{
  const ct = btoa("j".repeat(40));
  const T = Date.now();
  const post = async (gid: string, key: string, body: Record<string, unknown>, at = Date.now()) =>
    J(await postChat(req(`/api/group/${gid}/chat`, { method: "POST", key, body: JSON.stringify(body) }), gid, bucket, at));
  const idOf = (x: { body: Record<string, unknown> | null }) => String((x.body?.msg as { id?: string })?.id);
  const del = async (gid: string, key: string, id: string) => J(await deleteChat(req(`/api/group/${gid}/chat?id=${id}`, { method: "DELETE", key }), gid, bucket));
  const list = async (gid: string, key: string) => ((await J(await listTakenBack(req(`/api/group/${gid}/chat/gone`, { key }), gid, bucket))).body?.gone ?? []) as Record<string, unknown>[];
  const report = (gid: string, key: string, msg: string, ip: string) =>
    reportMessage(req(`/api/group/${gid}/chat/report`, { method: "POST", ip, key, body: JSON.stringify({ reason: "harassment", note: "", msg, rec: true }) }), gid, env).then(J);

  // (1) roles but no join time for this member: no records, no report by id (never "anyone")
  const A = await makeGroup(3);
  await bucket.put(`group/${A.gid}/roles`, bytes(JSON.stringify({ owner: A.ids[0], mods: {}, joined: { [A.ids[0]]: 1, [A.ids[1]]: 1 }, at: now })));
  const a1 = idOf(await post(A.gid, A.keys[1], { ct }));
  await del(A.gid, A.keys[1], a1);
  check("join time missing in a group with roles: no records listed", (await list(A.gid, A.keys[2])).length === 0 && (await list(A.gid, A.keys[0])).length === 1);
  check("…and no report by id", (await report(A.gid, A.keys[2], a1, "198.51.100.120")).status === 404);
  // putCard writes the join time even when another write to the roles lands first (compare-and-set, retried)
  const newcomer = secret();
  const nid = await sha256hex(newcomer);
  const put0 = bucket.put.bind(bucket);
  let raced = 0;
  (bucket as { put: typeof put0 }).put = async (key, value, opts) => {
    if (key === `group/${A.gid}/roles` && opts?.onlyIf && raced < 2) {
      raced++;
      await put0(key, (await (await bucket.get(key))!.arrayBuffer()) as ArrayBuffer); // someone else's write: a new etag
    }
    return put0(key, value, opts);
  };
  const pc = await J(await putCard(req(`/api/group/${A.gid}/${nid}`, { method: "PUT", key: newcomer, body: "z".repeat(40) }), A.gid, nid, bucket));
  (bucket as { put: typeof put0 }).put = put0;
  const rolesA = JSON.parse(new TextDecoder().decode(await (await bucket.get(`group/${A.gid}/roles`))!.arrayBuffer())) as { joined: Record<string, number> };
  check("a newcomer racing two other roles writes still gets a join time", pc.status === 200 && raced === 2 && typeof rolesA.joined[nid] === "number");
  // a member whose first join write was lost gets one at their next card write
  await J(await putCard(req(`/api/group/${A.gid}/${A.ids[2]}`, { method: "PUT", key: A.keys[2], body: "z".repeat(40) }), A.gid, A.ids[2], bucket));
  const rolesA2 = JSON.parse(new TextDecoder().decode(await (await bucket.get(`group/${A.gid}/roles`))!.arrayBuffer())) as { joined: Record<string, number> };
  check("a member with no join time gets one at their next card write (then: after the record, so still not listed)", typeof rolesA2.joined[A.ids[2]] === "number" && (await list(A.gid, A.keys[2])).length === 0);

  // (2) a group from before roles: the sender takes a message back, then claims the group; the record stays visible
  const B = await makeGroup(3);
  await bucket.delete(`group/${B.gid}/roles`);
  const b1 = idOf(await post(B.gid, B.keys[1], { ct }));
  await del(B.gid, B.keys[1], b1);
  check("no roles: anyone in the group gets the record", (await list(B.gid, B.keys[2])).some((t) => t.id === b1));
  const cl = await J(await rolesAction(req(`/api/group/${B.gid}/roles`, { method: "POST", key: B.keys[1], body: JSON.stringify({ action: "claim" }) }), B.gid, bucket, T + 1000));
  check("the sender claims the group", cl.status === 200);
  check("…and the record is still listed for the others (claim-time joins are 'before', not 'now')", (await list(B.gid, B.keys[2])).some((t) => t.id === b1) && (await list(B.gid, B.keys[0])).some((t) => t.id === b1));
  check("…and still reportable by id", (await report(B.gid, B.keys[2], b1, "198.51.100.121")).body?.stored === true);

  // (4) a new member (joined under an hour ago): a lower cap; an older one isn't held to it
  const C = await makeGroup(3);
  await bucket.put(`group/${C.gid}/roles`, bytes(JSON.stringify({ owner: C.ids[0], mods: {}, joined: { [C.ids[0]]: 1, [C.ids[1]]: T - 60_000 }, at: now })));
  const codes: number[] = [];
  for (let i = 0; i <= CHAT_POSTS_NEW_MEMBER; i++) codes.push((await post(C.gid, C.keys[1], { ct }, T + i)).status);
  const last = await post(C.gid, C.keys[1], { ct }, T + 100);
  check(`new member: ${CHAT_POSTS_NEW_MEMBER} posts in the first hour, then 429 with a plain message`, codes.slice(0, CHAT_POSTS_NEW_MEMBER).every((c) => c === 200) && codes[CHAT_POSTS_NEW_MEMBER] === 429 && /New members can send up to/.test(String(last.body?.error)), codes.join());
  const nojoin: number[] = [];
  for (let i = 0; i <= CHAT_POSTS_NEW_MEMBER; i++) nojoin.push((await post(C.gid, C.keys[2], { ct }, T + 200 + i)).status);
  check("new member: no join time in a group with roles counts as new", nojoin[CHAT_POSTS_NEW_MEMBER] === 429 && nojoin[CHAT_POSTS_NEW_MEMBER - 1] === 200);
  check("new member: an hour after joining, the normal cap applies", (await post(C.gid, C.keys[1], { ct }, T + 3_600_000)).status === 200);
  const old: number[] = [];
  for (let i = 0; i < CHAT_POSTS_NEW_MEMBER + 5; i++) old.push((await post(C.gid, C.keys[0], { ct }, T + 300 + i)).status);
  check("a member of long standing isn't held to the new-member cap", old.every((c) => c === 200));
  const D = await makeGroup(2);
  await bucket.delete(`group/${D.gid}/roles`);
  const dcodes: number[] = [];
  for (let i = 0; i < CHAT_POSTS_NEW_MEMBER + 5; i++) dcodes.push((await post(D.gid, D.keys[1], { ct }, T + i)).status);
  check("a group from before roles (no join times): only the per-member cap", dcodes.every((c) => c === 200));
}

/* ---- 10c6. (Dec 30, Fable's LOW notes on the follow-up) pruning join times; legacy members; moved groups ---- */
{
  const ct = btoa("q".repeat(40));
  const P = async () => {
    const k = secret();
    return { key: k, id: await sha256hex(k) };
  };
  const rolesOf = async (gid: string) => JSON.parse(new TextDecoder().decode(await (await bucket.get(`group/${gid}/roles`))!.arrayBuffer())) as { joined: Record<string, number>; removed?: Record<string, number>; carry?: Record<string, unknown> };
  const post = async (gid: string, key: string, body: Record<string, unknown> = { ct }) =>
    String(((await J(await postChat(req(`/api/group/${gid}/chat`, { method: "POST", key, body: JSON.stringify(body) }), gid, bucket))).body?.msg as { id?: string })?.id);
  const del = async (gid: string, key: string, id: string, at = Date.now()) => J(await deleteChat(req(`/api/group/${gid}/chat?id=${id}`, { method: "DELETE", key }), gid, bucket, at));
  const list = async (gid: string, key: string) => ((await J(await listTakenBack(req(`/api/group/${gid}/chat/gone`, { key }), gid, bucket))).body?.gone ?? []) as Record<string, unknown>[];
  const role = async (gid: string, key: string, body: Record<string, unknown>, at = Date.now()) =>
    J(await rolesAction(req(`/api/group/${gid}/roles`, { method: "POST", key, body: JSON.stringify(body) }), gid, bucket, at));
  const card = async (gid: string, who: { key: string; id: string }) => J(await putCard(req(`/api/group/${gid}/${who.id}`, { method: "PUT", key: who.key, body: "z".repeat(40) }), gid, who.id, bucket));
  const report = (gid: string, key: string, msg: string, ip: string) =>
    reportMessage(req(`/api/group/${gid}/chat/report`, { method: "POST", ip, key, body: JSON.stringify({ reason: "harassment", note: "", msg, rec: true }) }), gid, env).then(J);
  const T = Date.now();
  const tick = () => new Promise((r) => setTimeout(r, 3)); // (a later millisecond: join times and take-backs compare by ms)

  // (1) pruneJoined on its own
  const hex = (i: number) => i.toString(16).padStart(64, "0");
  const gone = Object.fromEntries(Array.from({ length: JOINED_GONE_MAX + 30 }, (_, i) => [hex(1000 + i), 10 + i]));
  const pr = pruneJoined({ owner: hex(1), mods: { [hex(2)]: 5 }, removed: { [hex(3)]: 5 }, joined: { [hex(1)]: 1, [hex(2)]: 2, [hex(3)]: 3, [hex(4)]: 4, ...gone } }, [hex(4)]);
  check("pruneJoined: keeps the owner, co-leaders, removed ids and card holders, however old", [1, 2, 3, 4].every((i) => pr[hex(i)] === i));
  check(`pruneJoined: of the people who left, keeps the ${JOINED_GONE_MAX} who joined last`, Object.keys(pr).length === 4 + JOINED_GONE_MAX && pr[hex(1000 + JOINED_GONE_MAX + 29)] === 10 + JOINED_GONE_MAX + 29 && !(hex(1000) in pr) && !(hex(1029) in pr) && hex(1030) in pr);
  check("pruneJoined: never adds an entry (a card with no join time stays without one)", !(hex(5) in pruneJoined({ owner: hex(1), mods: {}, joined: {} }, [hex(5)])));

  // (2) a card PUT that adds a join time prunes the old ones; a roles write (mod) does too
  const A = await makeGroup(3);
  const many = Object.fromEntries(Array.from({ length: JOINED_GONE_MAX + 50 }, (_, i) => [hex(5000 + i), T - 1_000_000 + i]));
  await bucket.put(`group/${A.gid}/roles`, bytes(JSON.stringify({ owner: A.ids[0], mods: {}, joined: { [A.ids[0]]: 1, [A.ids[1]]: 2, [A.ids[2]]: 3, ...many }, at: now })));
  const nc = await P();
  const pc = await card(A.gid, nc);
  let rA = await rolesOf(A.gid);
  check("card PUT: the newcomer gets a join time and the map is pruned to the cap", pc.status === 200 && typeof rA.joined[nc.id] === "number" && Object.keys(rA.joined).length === 4 + JOINED_GONE_MAX, String(Object.keys(rA.joined).length));
  check("card PUT: the members' own (old) join times are untouched", rA.joined[A.ids[0]] === 1 && rA.joined[A.ids[1]] === 2 && rA.joined[A.ids[2]] === 3);
  check("card PUT: the oldest of those who left went, the newest stayed", !(hex(5000) in rA.joined) && hex(5000 + JOINED_GONE_MAX + 49) in rA.joined);
  // someone who left recently can still be removed by id (their join time is kept)
  const leaver = hex(5000 + JOINED_GONE_MAX + 49);
  let x = await role(A.gid, A.keys[0], { action: "remove", target: leaver });
  rA = await rolesOf(A.gid);
  check("a member who left recently can still be removed by their id", x.status === 200 && !!rA.removed?.[leaver] && leaver in rA.joined);
  // (Fable MED, Dec 30) one pushed out by churn (pruned) can still be blocked by id
  x = await role(A.gid, A.keys[0], { action: "remove", target: hex(5000) });
  rA = await rolesOf(A.gid);
  check("a leaver whose join time was pruned can still be removed by their id", x.status === 200 && !!rA.removed?.[hex(5000)]);
  // another 100 + leave, then a mod write: the removed id's join time stays even past the cap
  await bucket.put(`group/${A.gid}/roles`, bytes(JSON.stringify({ ...rA, joined: { ...rA.joined, ...Object.fromEntries(Array.from({ length: JOINED_GONE_MAX }, (_, i) => [hex(9000 + i), T + i])) } })));
  x = await role(A.gid, A.keys[0], { action: "mod", target: A.ids[1] });
  rA = await rolesOf(A.gid);
  check("a roles write (mod) prunes too, keeping the removed id's join time", x.status === 200 && Object.keys(rA.joined).length === 5 + JOINED_GONE_MAX && rA.joined[leaver] === T - 1_000_000 + JOINED_GONE_MAX + 49 && hex(9000) in rA.joined, String(Object.keys(rA.joined).length));
  // a removed member still gets the records that concern them after pruning
  const a1 = await post(A.gid, A.keys[1]);
  await del(A.gid, A.keys[1], a1);
  x = await role(A.gid, A.keys[0], { action: "remove", target: A.ids[2] });
  await role(A.gid, A.keys[0], { action: "mod", target: nc.id }); // (a later write, pruning again)
  check("a removed member's join time survives pruning: they still get the record", x.status === 200 && (await list(A.gid, A.keys[2])).some((t) => t.id === a1));

  // (3) a legacy member (a card, no join time in a group with roles) fails closed, through pruning too
  const L = await makeGroup(3);
  await bucket.put(`group/${L.gid}/roles`, bytes(JSON.stringify({ owner: L.ids[0], mods: {}, joined: { [L.ids[0]]: 1, [L.ids[1]]: 1 }, at: now })));
  const l1 = await post(L.gid, L.keys[1]);
  await del(L.gid, L.keys[1], l1);
  await role(L.gid, L.keys[0], { action: "mod", target: L.ids[1] }); // a roles write that prunes
  check("legacy member: still no join time after a pruning write", !(L.ids[2] in (await rolesOf(L.gid)).joined));
  check("legacy member: no take-back records listed (fail closed)", (await list(L.gid, L.keys[2])).length === 0 && (await list(L.gid, L.keys[0])).some((t) => t.id === l1));
  check("legacy member: no report by the record's id (404)", (await report(L.gid, L.keys[2], l1, "198.51.100.130")).status === 404);
  await tick();
  await card(L.gid, { key: L.keys[2], id: L.ids[2] });
  check("legacy member: their next card write gives a join time of now, so the older record stays hidden", ((await rolesOf(L.gid)).joined[L.ids[2]] ?? 0) >= T && (await list(L.gid, L.keys[2])).length === 0);

  // (4) a group that moves: join times in the new group
  const M = await makeGroup(4); // leader, a member of long standing, a legacy member (no join time), one whose carry never lands
  const J0 = T - 30 * 86_400_000;
  await bucket.put(`group/${M.gid}/roles`, bytes(JSON.stringify({ owner: M.ids[0], mods: {}, joined: { [M.ids[0]]: J0 - 5, [M.ids[1]]: J0, [M.ids[3]]: J0 + 7 }, at: now })));
  const m1 = await post(M.gid, M.keys[0]);
  await del(M.gid, M.keys[0], m1, T); // a take-back in the old group before the move
  const code2 = newCode();
  const gid2 = (await deriveKeys(code2, "group")).id;
  const lead2 = await P();
  await putMeta(new Request(`https://versesacross.com/api/group/${gid2}`, { method: "PUT", headers: { "if-none-match": "*" }, body: bytes("y".repeat(40)) }), gid2, bucket);
  await card(gid2, lead2);
  const MT = Date.now(); // (the move happens now; members follow after it)
  const mvRes = await J(
    await rolesAction(
      new Request(`https://versesacross.com/api/group/${M.gid}/roles`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-member-key": M.keys[0], "x-new-member-key": lead2.key },
        body: JSON.stringify({ action: "move", to: gid2, lead: btoa("z".repeat(60)), entries: { [M.ids[0]]: btoa("y".repeat(60)) } }),
      }),
      M.gid,
      bucket,
      MT,
    ),
  );
  check("moved: the move stands", mvRes.status === 200, JSON.stringify(mvRes.body));
  const r2 = await rolesOf(gid2);
  check("moved: the leader's join time comes along", r2.joined[lead2.id] === J0 - 5);
  check("moved: the old group's join times are left as they were (its records still read by them)", (await rolesOf(M.gid)).joined[M.ids[1]] === J0 && (await list(M.gid, M.keys[1])).some((t) => t.id === m1));
  const follow = async (i: number, doCarry = true) => {
    const m2 = await P();
    await card(gid2, m2);
    if (doCarry)
      await J(
        await rolesAction(
          new Request(`https://versesacross.com/api/group/${gid2}/roles`, { method: "POST", headers: { "content-type": "application/json", "x-member-key": m2.key, "x-old-member-key": M.keys[i] }, body: JSON.stringify({ action: "carry" }) }),
          gid2,
          bucket,
          Date.now(),
        ),
      );
    return m2;
  };
  const long2 = await follow(1);
  const legacy2 = await follow(2);
  const nocarry2 = await follow(3, false);
  const j2 = (await rolesOf(gid2)).joined;
  check("moved: a member carried over keeps their original join time", j2[long2.id] === J0, String(j2[long2.id]));
  check("moved: a legacy member (no join time) carried over gets the move's time (fail closed: nothing before the move)", j2[legacy2.id] === MT, String(j2[legacy2.id]));
  check("moved: a member whose carry never lands has their card's time (later, so fail closed)", (j2[nocarry2.id] ?? 0) >= T && j2[nocarry2.id] !== J0 + 7);
  // a take-back in the new group, after the move: it concerns all three
  const n1 = await post(gid2, lead2.key);
  await del(gid2, lead2.key, n1);
  check("moved: all three get the new group's record (each joined before it was taken back)", (await list(gid2, long2.key)).some((t) => t.id === n1) && (await list(gid2, legacy2.key)).some((t) => t.id === n1) && (await list(gid2, nocarry2.key)).some((t) => t.id === n1));
  await tick();
  const late = await P();
  await card(gid2, late);
  check("moved: a newcomer to the new group after the take-back doesn't", (await list(gid2, late.key)).length === 0);
}

/* ---- 10d. (Dec 23, step 2; Fable) a group that moved to a new code leaves the directory ---- */
{
  now += 2 * 86_400_000; // (a fresh day: the day's listing counts start again)
  // (Dec 23, step 4) moved more than an hour ago: past the wait for the leader's app to move the listing
  const movedRoles = (g: { ids: string[] }, at = now - 2 * 3600_000) => bytes(JSON.stringify({ owner: g.ids[0], mods: {}, joined: {}, at: now, moved: { at, n: "0".repeat(32) } }));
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
  // (Dec 23, step 4) just moved: the listing waits for the leader's app (an hour), it isn't broken or abandoned
  check("housekeeping: just moved (under an hour) is no reason to drop", dropReason({ members: 2, ownerSeen: new Date(now).toISOString(), moved: true, movedAt: now - 60_000 }, now) === null);
  check("housekeeping: moved over an hour ago is", dropReason({ members: 2, ownerSeen: new Date(now).toISOString(), moved: true, movedAt: now - 3600_001 }, now) === "moved");
  check("housekeeping: a move time in the future counts as moved (not held)", dropReason({ members: 2, ownerSeen: new Date(now).toISOString(), moved: true, movedAt: now + 60_000 }, now) === "moved");
  const W = await makeGroup(1);
  x = await J(await PUT(W, W.keys[0], form(W.code), "198.51.100.94"));
  const wlid = String((x.body?.listing as { lid?: string } | undefined)?.lid);
  await bucket.put(`group/${W.gid}/roles`, movedRoles(W, now - 60_000));
  x = await J(await joinOpen(req(`/api/groups/open/${wlid}/join`, { method: "POST", ip: "198.51.100.95" }), wlid, env));
  check("just moved: joining is refused for now (409), with no code", x.status === 409 && /moving to a new code/.test(String(x.body?.error)) && !JSON.stringify(x.body).includes(W.code));
  check("just moved: the listing is kept (for the leader's app to move it)", !!db.raw.prepare("SELECT 1 FROM group_listings WHERE lid = ?").get(wlid));
  db.raw.prepare("UPDATE group_listings SET stats_at = NULL WHERE lid = ?").run(wlid);
  await listOpen(req("/api/groups/open?x=moving"), env);
  check("just moved: the directory's refresh keeps it too", !!db.raw.prepare("SELECT 1 FROM group_listings WHERE lid = ?").get(wlid));
  now += 2 * 3600_000;
  x = await J(await joinOpen(req(`/api/groups/open/${wlid}/join`, { method: "POST", ip: "198.51.100.96" }), wlid, env));
  check("an hour on with no move of the listing: it goes (the fallback)", x.status === 404 && !db.raw.prepare("SELECT 1 FROM group_listings WHERE lid = ?").get(wlid));
}

/* ---- 10e. (Dec 23, step 4) the listing follows the group to its new code (real moves through moveAction) ---- */
{
  now += 2 * 86_400_000;
  const P = async () => {
    const k = secret();
    return { key: k, id: await sha256hex(k) };
  };
  const enc = (v: unknown) => bytes(JSON.stringify(v));
  const rawOf = async (key: string) => JSON.parse(new TextDecoder().decode(await (await bucket.get(key))!.arrayBuffer())) as Record<string, unknown>;
  /** A real move (src/lib/group-server.ts moveAction): the leader's app writes the new group's details and card, then
   * POSTs the move. Returns the new code, gid, the leader's new secret and the move's n. */
  async function realMove(g: { gid: string; keys: string[]; ids: string[] }) {
    const code2 = newCode();
    const gid2 = (await deriveKeys(code2, "group")).id;
    const lead2 = await P();
    const meta = await putMeta(new Request(`https://versesacross.com/api/group/${gid2}`, { method: "PUT", headers: { "if-none-match": "*" }, body: bytes("y".repeat(40)) }), gid2, bucket);
    const card = await putCard(new Request(`https://versesacross.com/api/group/${gid2}/${lead2.id}`, { method: "PUT", headers: { "x-member-key": lead2.key }, body: bytes("x".repeat(40)) }), gid2, lead2.id, bucket);
    const res = await rolesAction(
      new Request(`https://versesacross.com/api/group/${g.gid}/roles`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-member-key": g.keys[0], "x-new-member-key": lead2.key },
        body: JSON.stringify({ action: "move", to: gid2, lead: btoa("z".repeat(60)), entries: { [g.ids[0]]: btoa("y".repeat(60)) } }),
      }),
      g.gid,
      bucket,
      now,
    );
    const n = String(((await rawOf(`group/${g.gid}/roles`)).moved as { n?: string } | undefined)?.n);
    return { code2, gid2, lead2, n, ok: meta.ok && card.ok && res.status === 200 };
  }
  /** a member follows into the new group and carries their place over (this rewrites the new roles, dropping `mv`) */
  async function carry(g: { gid: string; keys: string[] }, gid2: string) {
    const m2 = await P();
    await putCard(new Request(`https://versesacross.com/api/group/${gid2}/${m2.id}`, { method: "PUT", headers: { "x-member-key": m2.key }, body: bytes("x".repeat(40)) }), gid2, m2.id, bucket);
    return rolesAction(
      new Request(`https://versesacross.com/api/group/${gid2}/roles`, { method: "POST", headers: { "content-type": "application/json", "x-member-key": m2.key, "x-old-member-key": g.keys[1] }, body: JSON.stringify({ action: "carry" }) }),
      gid2,
      bucket,
      now,
    );
  }
  const MOVE = (g: { gid: string }, oldKey: string, newKey: string, body: Record<string, unknown>, ip = "198.51.100.120", e: ListingsEnv = env) =>
    moveListing(
      new Request(`https://versesacross.com/api/group/${g.gid}/listing`, {
        method: "POST",
        headers: { "cf-connecting-ip": ip, "content-type": "application/json", "x-member-key": oldKey, "x-new-member-key": newKey },
        body: JSON.stringify(body),
      }),
      g.gid,
      e,
    ).then(J);
  const rowOf = (lid: string) => db.raw.prepare("SELECT * FROM group_listings WHERE lid = ?").get(lid) as Record<string, unknown> | undefined;
  const listIt = async (g: { gid: string; code: string; keys: string[] }, ip: string) => {
    const x = await J(await PUT(g, g.keys[0], form(g.code), ip));
    return String((x.body?.listing as { lid?: string } | undefined)?.lid);
  };
  /** the app's side (src/lib/group-listing-follow.ts) against the real handlers; `sent` keeps every request body */
  type Hook = (method: string, url: string, run: () => Promise<Response>) => Promise<Response>;
  const appFollow = (g: { gid: string; code: string; keys: string[] }, mv: { gid2: string; code2: string; lead2: { key: string } }, hook?: Hook, keep = true) => {
    const sent: string[] = [];
    const f = async (u: string, init: RequestInit = {}) => {
      const gid = /\/api\/group\/([a-f0-9]{64})\/listing/.exec(u)![1];
      const method = init.method ?? "GET";
      if (typeof init.body === "string") sent.push(init.body);
      const run = () => {
        const r = new Request(`https://versesacross.com${u}`, { method, headers: { ...(init.headers as Record<string, string>), "cf-connecting-ip": "198.51.100.150" }, ...(init.body ? { body: init.body } : {}) });
        return method === "POST" ? moveListing(r, gid, env) : method === "DELETE" ? deleteListing(r, gid, env) : getListing(r, gid, env);
      };
      return hook ? hook(method, u, run) : run();
    };
    const result = followListing({ fetch: f, oldGid: g.gid, newGid: mv.gid2, oldSecret: g.keys[0], newSecret: mv.lead2.key, oldCode: g.code, newCode: mv.code2, keep, sleep: async () => {} });
    return result.then((r) => ({ r, sent }));
  };

  const G = await makeGroup(2);
  const lid = await listIt(G, "198.51.100.110");
  check("follow: an open group is listed", !!rowOf(lid));
  await reportOpen(req(`/api/groups/open/${lid}/report`, { method: "POST", ip: "198.51.100.111", body: JSON.stringify({ reason: "spam", note: "", website: "", openMs: 5000 }) }), lid, env);
  let x = await MOVE(G, G.keys[0], secret(), { action: "move", to: "1".repeat(64) });
  check("follow: refused before the group has moved (409)", x.status === 409 && /hasn't moved/.test(String(x.body?.error)));
  const mv = await realMove(G);
  check("a real move (moveAction) stands", mv.ok);
  check("…it leaves the note the listing checks (groupmoving/<gid2>/<n>, from the old gid)", (await rawOf(`groupmoving/${mv.gid2}/${mv.n}`)).from === G.gid);
  check("…and the new roles carry its mark (mv = n)", (await rawOf(`group/${mv.gid2}/roles`)).mv === mv.n);
  x = await MOVE(G, G.keys[1], mv.lead2.key, { action: "move", to: mv.gid2 });
  check("follow: only the old group's leader (a member is refused, 403)", x.status === 403);
  x = await MOVE(G, G.keys[0], secret(), { action: "move", to: mv.gid2 });
  check("follow: the leader must prove their place in the new group too (403)", x.status === 403);
  x = await MOVE(G, G.keys[0], mv.lead2.key, { action: "move", to: "not-a-gid" });
  check("follow: the new gid must be a gid (400)", x.status === 400);
  x = await MOVE(G, G.keys[0], mv.lead2.key, { action: "move", to: mv.gid2, code: newCode(), code2: mv.code2 });
  check("follow: codes sent must be this group's (403)", x.status === 403 && /isn't this group's/.test(String(x.body?.error)));
  x = await MOVE(G, G.keys[0], mv.lead2.key, { action: "move", to: mv.gid2, code: G.code, code2: newCode() });
  check("follow: …and the new group's (403)", x.status === 403 && /isn't the new group's/.test(String(x.body?.error)));
  const other = await makeGroup(1);
  x = await MOVE(G, G.keys[0], other.keys[0], { action: "move", to: other.gid });
  check("follow: a new group that didn't come from this one is refused (403)", x.status === 403 && /isn't the group this one moved to/.test(String(x.body?.error)));
  // a leftover new group from an earlier, failed attempt (from this gid, but not the move that stood)
  const stray = (await deriveKeys(newCode(), "group")).id;
  const strayLead = await P();
  await bucket.put(`group/${stray}/${strayLead.id}`, bytes("x".repeat(40)));
  await bucket.put(`group/${stray}/roles`, enc({ owner: strayLead.id, mods: {}, joined: {}, at: now, from: G.gid, mv: "e".repeat(32) }));
  x = await MOVE(G, G.keys[0], strayLead.key, { action: "move", to: stray });
  check("follow: a new group from a failed earlier attempt is refused (403)", x.status === 403);
  check("follow: an unknown action is refused", (await MOVE(G, G.keys[0], mv.lead2.key, { action: "nope", to: mv.gid2 })).status === 400);
  const busy: ListingsEnv = { ...env, DIRECTORY_LIMIT: { limit: async () => ({ success: false }) } };
  check("follow: the network's limit applies", (await MOVE(G, G.keys[0], mv.lead2.key, { action: "move", to: mv.gid2 }, "198.51.100.112", busy)).status === 429);
  x = await MOVE(G, G.keys[0], mv.lead2.key, { action: "move", to: mv.gid2 });
  check("follow: an open listing asks for the codes first (409 needCode), and nothing changes", x.status === 409 && x.body?.needCode === true && rowOf(lid)?.gid === G.gid);

  const f1 = await appFollow(G, mv);
  const r = rowOf(lid);
  check("follow (the app): the listing moves (same lid, new gid, the new code)", f1.r === "relisted" && r?.gid === mv.gid2 && r?.code === mv.code2, f1.r);
  check("follow: the old code isn't stored any more", !db.raw.prepare("SELECT 1 FROM group_listings WHERE code = ?").get(G.code));
  check("follow: its report stays with it", (db.raw.prepare("SELECT COUNT(*) AS n FROM group_listing_reports WHERE lid = ?").get(lid) as { n: number }).n === 1);
  check("follow: its numbers are the new group's", r?.members === 1);
  check("follow: the app's first request carried no code; the codes went only after the server asked", !f1.sent[0].includes("code") && f1.sent.slice(1).some((b) => b.includes(mv.code2)));
  x = await MOVE(G, G.keys[0], mv.lead2.key, { action: "move", to: mv.gid2 });
  check("follow: sent twice, the second just says it's done", x.status === 200 && rowOf(lid)?.gid === mv.gid2);
  x = await J(await joinOpen(req(`/api/groups/open/${lid}/join`, { method: "POST", ip: "198.51.100.113" }), lid, env));
  check("follow: joining from the directory now hands out the new code", x.status === 200 && x.body?.code === mv.code2, JSON.stringify(x.body));
  const shown = (await listOpen(req("/api/groups/open?x=follow"), env).then((res) => res.json())) as { listings: { lid: string }[] };
  check("follow: it's in the directory, with no code or gid in the list", shown.listings.some((l) => l.lid === lid) && !JSON.stringify(shown).includes(mv.code2) && !JSON.stringify(shown).includes(mv.gid2));
  x = await J(await getListing(req(`/api/group/${mv.gid2}/listing`, { key: mv.lead2.key }), mv.gid2, env));
  check("follow: the new group's leader sees it listed", x.status === 200 && (x.body?.listing as { lid?: string } | null)?.lid === lid);
  now += 60_000;
  x = await J(await PUT({ gid: mv.gid2 }, mv.lead2.key, form(mv.code2, { name: "Psalms, moved" }), "198.51.100.114"));
  check("follow: the new leader can update it as usual", x.status === 200 && rowOf(lid)?.name === "Psalms, moved");

  // the move's note proves it once a carry has dropped the new roles' mark; without either, refused
  const H = await makeGroup(2);
  const hlid = await listIt(H, "198.51.100.115");
  const mvH = await realMove(H);
  check("a member carries over in the new group (the real carry drops `mv`)", (await carry(H, mvH.gid2)).status === 200 && !("mv" in (await rawOf(`group/${mvH.gid2}/roles`))));
  check("follow: proven by the move's note", (await appFollow(H, mvH)).r === "relisted" && rowOf(hlid)?.gid === mvH.gid2);
  const K = await makeGroup(2);
  const klid = await listIt(K, "198.51.100.117");
  const mvK = await realMove(K);
  await carry(K, mvK.gid2);
  bucket.store.delete(`groupmoving/${mvK.gid2}/${mvK.n}`);
  x = await MOVE(K, K.keys[0], mvK.lead2.key, { action: "move", to: mvK.gid2, code: K.code, code2: mvK.code2 }, "198.51.100.118");
  check("follow: with neither mark nor note it's refused, and the listing stays put", x.status === 403 && rowOf(klid)?.gid === K.gid);

  // (Fable) a listing the leader took out (code forgotten) but kept for its reports: moves without the new code ever
  // being sent, stays unlisted, and the leader is told nothing
  const U = await makeGroup(1);
  const ulid = await listIt(U, "198.51.100.121");
  db.raw.prepare("UPDATE group_listings SET code = NULL, reports = 1 WHERE lid = ?").run(ulid);
  const mvU = await realMove(U);
  const fU = await appFollow(U, mvU);
  check("unlisted row: it moves, still without a code", fU.r === "none" && rowOf(ulid)?.gid === mvU.gid2 && rowOf(ulid)?.code === null, fU.r);
  check("unlisted row: neither code was ever sent", !fU.sent.some((b) => b.includes(mvU.code2) || b.includes(U.code)));
  const U2 = await makeGroup(1);
  const u2lid = await listIt(U2, "198.51.100.130");
  db.raw.prepare("UPDATE group_listings SET code = NULL WHERE lid = ?").run(u2lid);
  const mvU2 = await realMove(U2);
  x = await MOVE(U2, U2.keys[0], mvU2.lead2.key, { action: "move", to: mvU2.gid2, code: U2.code, code2: mvU2.code2 }, "198.51.100.131");
  check("unlisted row: a new code sent anyway isn't kept", x.status === 200 && rowOf(u2lid)?.code === null);

  // (Fable) the reply lost after the move landed, and every retry failing: the app looks at the new group first
  const L1 = await makeGroup(1);
  const l1lid = await listIt(L1, "198.51.100.132");
  const mvL1 = await realMove(L1);
  let landed = false;
  const fL1 = await appFollow(L1, mvL1, async (method, _u, run) => {
    if (method !== "POST") return run();
    if (!landed) {
      const res = await run();
      if (res.status === 200) landed = true;
      else return res; // (the needCode answer comes through)
    }
    throw new TypeError("network"); // (the reply is lost; later tries fail too)
  });
  check("lost reply: the leader is told it moved (not 'taken out'), and it really did", fL1.r === "relisted" && landed && rowOf(l1lid)?.gid === mvL1.gid2 && rowOf(l1lid)?.code === mvL1.code2, fL1.r);
  // the server stumbling every time: the old listing is taken out, and the leader is told so
  const L2 = await makeGroup(1);
  const l2lid = await listIt(L2, "198.51.100.133");
  const mvL2 = await realMove(L2);
  const fL2 = await appFollow(L2, mvL2, async (method, _u, run) => (method === "POST" ? new Response("{}", { status: 503 }) : run()));
  check("server down for the move: the old listing is taken out ('unlisted')", fL2.r === "unlisted" && !rowOf(l2lid), fL2.r);
  // (Fable) the move lands late, while the app is taking the old listing out: it looks again and says "relisted"
  const L4 = await makeGroup(1);
  const l4lid = await listIt(L4, "198.51.100.140");
  const mvL4 = await realMove(L4);
  const fL4 = await appFollow(L4, mvL4, async (method, _u, run) => {
    if (method === "POST") return new Response("{}", { status: 503 });
    if (method === "DELETE") await MOVE(L4, L4.keys[0], mvL4.lead2.key, { action: "move", to: mvL4.gid2, code: L4.code, code2: mvL4.code2 }, "198.51.100.141");
    return run();
  });
  check("late move during the take-out: told 'relisted', and it is", fL4.r === "relisted" && rowOf(l4lid)?.gid === mvL4.gid2 && rowOf(l4lid)?.code === mvL4.code2, fL4.r);
  // and nothing can be checked afterwards: 'unknown', nothing taken out
  const L3 = await makeGroup(1);
  const l3lid = await listIt(L3, "198.51.100.134");
  const mvL3 = await realMove(L3);
  let gets = 0;
  const fL3 = await appFollow(L3, mvL3, async (method, _u, run) => {
    if (method === "GET" && gets++ === 0) return run();
    throw new TypeError("offline");
  });
  check("offline after the first check: 'unknown', and the old listing is left for the server's hour", fL3.r === "unknown" && rowOf(l3lid)?.gid === L3.gid, fL3.r);

  // (Dec 24, review) the leader's choice in the confirm: "Take it out of the directory"
  check("choice: keep only when known to be listed and chosen", keepListing(true, true) && !keepListing(true, false) && !keepListing(null, true) && !keepListing(false, true));
  const C1 = await makeGroup(1);
  const c1lid = await listIt(C1, "198.51.100.160");
  const mvC1 = await realMove(C1);
  const fC1 = await appFollow(C1, mvC1, undefined, false);
  check("choice 'take it out': told 'takenOut', the listing is gone, nothing at the new gid", fC1.r === "takenOut" && !rowOf(c1lid) && !db.raw.prepare("SELECT 1 FROM group_listings WHERE gid = ?").get(mvC1.gid2), fC1.r);
  check("choice 'take it out': neither code is ever sent to the directory", !fC1.sent.some((b) => b.includes(mvC1.code2) || b.includes(C1.code)));
  check("choice 'take it out': joining from the old listing hands out nothing", (await J(await joinOpen(req(`/api/groups/open/${c1lid}/join`, { method: "POST", ip: "198.51.100.161" }), c1lid, env))).status === 404);
  // a listed row with a report: kept for the team, but without any code (nothing to hand out), at the old gid
  const C2 = await makeGroup(1);
  const c2lid = await listIt(C2, "198.51.100.162");
  db.raw.prepare("UPDATE group_listings SET reports = 1 WHERE lid = ?").run(c2lid);
  const mvC2 = await realMove(C2);
  const fC2 = await appFollow(C2, mvC2, undefined, false);
  check("choice 'take it out', reported row: kept without a code at the old gid", fC2.r === "takenOut" && rowOf(c2lid)?.code === null && rowOf(c2lid)?.gid === C2.gid, fC2.r);
  // choice "keep it": as before, the directory hands out the new code (the confirm said a removed person could rejoin)
  const C3 = await makeGroup(1);
  const c3lid = await listIt(C3, "198.51.100.163");
  const mvC3 = await realMove(C3);
  const fC3 = await appFollow(C3, mvC3, undefined, true);
  x = await J(await joinOpen(req(`/api/groups/open/${c3lid}/join`, { method: "POST", ip: "198.51.100.164" }), c3lid, env));
  check("choice 'keep it': relisted, and joining hands out the new code to anyone", fC3.r === "relisted" && x.status === 200 && x.body?.code === mvC3.code2, fC3.r);
  // (Dec 24, re-review) the first check fails but the take-out works: the leader is still told it's out
  const C6 = await makeGroup(1);
  const c6lid = await listIt(C6, "198.51.100.169");
  const mvC6 = await realMove(C6);
  let firstGet = true;
  const fC6 = await appFollow(C6, mvC6, async (method, _u, run) => {
    if (method === "GET" && firstGet) {
      firstGet = false;
      throw new TypeError("offline");
    }
    return run();
  }, false);
  check("choice 'take it out', first check lost: told 'takenOut' (not 'none'), and it's out", fC6.r === "takenOut" && !rowOf(c6lid), fC6.r);
  // not listed, with "take it out" (the default): nothing to say
  const C4 = await makeGroup(1);
  const mvC4 = await realMove(C4);
  check("choice 'take it out', never listed: 'none'", (await appFollow(C4, mvC4, undefined, false)).r === "none");
  // the take-out can't reach the server: 'unknown' (the old listing waits for the server's fallback; joins refused)
  const C5 = await makeGroup(1);
  const c5lid = await listIt(C5, "198.51.100.165");
  const mvC5 = await realMove(C5);
  const fC5 = await appFollow(C5, mvC5, async (method, _u, run) => (method === "DELETE" ? new Response("{}", { status: 503 }) : run()), false);
  x = await J(await joinOpen(req(`/api/groups/open/${c5lid}/join`, { method: "POST", ip: "198.51.100.166" }), c5lid, env));
  check("choice 'take it out', server down: 'unknown', and joining is refused meanwhile with no code", fC5.r === "unknown" && x.status === 409 && !JSON.stringify(x.body).includes(mvC5.code2) && rowOf(c5lid)?.gid === C5.gid, fC5.r);

  // (Dec 24, review) the move stood but its reply was lost: moveGroup threw, and the leader's app later follows the
  // hand-off (followMove). Its record (kept before sending) says how to follow the listing and who needs an invite
  {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const LR = await makeGroup(1);
    const lrlid = await listIt(LR, "198.51.100.167");
    const mvLR = await realMove(LR);
    saveMoveRecord(store, LR.code, { code: mvLR.code2, keep: true, handed: ["Ann"], needInvite: ["Ben"], at: Date.now() });
    const plan = leaderFollowPlan(takeMoveRecord(store, LR.code), mvLR.code2, true);
    check("lost reply: the leader's plan follows the listing as chosen, with the invite list", plan.follow && plan.keep && plan.note?.needInvite.join() === "Ben" && plan.note?.handed.join() === "Ann");
    check("lost reply: the record is used once", takeMoveRecord(store, LR.code) === null && !mem.get(MOVE_RECORDS_KEY)?.includes(LR.code));
    const fLR = await appFollow(LR, mvLR, undefined, plan.keep);
    check("lost reply, 'keep it': the listing follows (it no longer silently drops)", fLR.r === "relisted" && rowOf(lrlid)?.gid === mvLR.gid2, fLR.r);
    const LT = await makeGroup(1);
    const ltlid = await listIt(LT, "198.51.100.168");
    const mvLT = await realMove(LT);
    saveMoveRecord(store, LT.code, { code: mvLT.code2, keep: false, handed: [], needInvite: ["Cy"], at: Date.now() });
    const planT = leaderFollowPlan(takeMoveRecord(store, LT.code), mvLT.code2, true);
    const fLT = await appFollow(LT, mvLT, undefined, planT.keep);
    check("lost reply, 'take it out': taken out as chosen", !planT.keep && fLT.r === "takenOut" && !rowOf(ltlid), fLT.r);
    // a record from another attempt (a different new code), none at all, or not the leader
    saveMoveRecord(store, "OLD-CODE", { code: "OTHER", keep: true, handed: ["x"], needInvite: ["y"], at: Date.now() });
    const other = leaderFollowPlan(takeMoveRecord(store, "OLD-CODE"), "THIS", true);
    check("lost reply: a record for another attempt isn't used (taken out, no invite list)", other.follow && !other.keep && other.note === null);
    check("lost reply: no record on this device: taken out, no invite list", JSON.stringify(leaderFollowPlan(null, "THIS", true)) === JSON.stringify({ follow: true, keep: false, note: null }));
    check("lost reply: a member (not the leader) doesn't touch the listing", !leaderFollowPlan({ code: "THIS", keep: true, handed: [], needInvite: [], at: Date.now() }, "THIS", false).follow);
    saveMoveRecord(store, "STALE", { code: "S", keep: true, handed: [], needInvite: [], at: Date.now() - 91 * 86_400_000 });
    check("lost reply: a record over 90 days old isn't used", takeMoveRecord(store, "STALE") === null);
    for (let i = 0; i < 25; i++) saveMoveRecord(store, `C${i}`, { code: `N${i}`, keep: false, handed: [], needInvite: [], at: Date.now() });
    check("lost reply: at most 20 records kept (the newest)", Object.keys(JSON.parse(mem.get(MOVE_RECORDS_KEY)!)).length === 20 && takeMoveRecord(store, "C24")?.code === "N24" && takeMoveRecord(store, "C0") === null);
    const broken = { getItem: () => "{not json", setItem: () => { throw new Error("QuotaExceededError"); } };
    saveMoveRecord(broken, "X", { code: "Y", keep: true, handed: [], needInvite: [], at: Date.now() });
    check("lost reply: storage that won't save or read is fine (no record)", takeMoveRecord(broken, "X") === null);
  }

  // hidden by the team: it doesn't follow, and the new group can't be listed fresh either (nor after a second move)
  const Hd = await makeGroup(1);
  const hdlid = await listIt(Hd, "198.51.100.123");
  db.raw.prepare("UPDATE group_listings SET status = 'hidden', code = NULL WHERE lid = ?").run(hdlid);
  const mvHd = await realMove(Hd);
  check("hidden: the app doesn't try ('none')", (await appFollow(Hd, mvHd)).r === "none");
  x = await MOVE(Hd, Hd.keys[0], mvHd.lead2.key, { action: "move", to: mvHd.gid2 }, "198.51.100.124");
  check("hidden: the listing doesn't follow (409) and stays hidden at the old gid", x.status === 409 && rowOf(hdlid)?.gid === Hd.gid && rowOf(hdlid)?.status === "hidden");
  x = await J(await PUT({ gid: mvHd.gid2 }, mvHd.lead2.key, form(mvHd.code2), "198.51.100.125"));
  check("hidden: the new group can't be listed fresh", x.status === 409 && /took this group out/.test(String(x.body?.error)));
  const mvHd2 = await realMove({ gid: mvHd.gid2, keys: [mvHd.lead2.key], ids: [mvHd.lead2.id] });
  x = await J(await PUT({ gid: mvHd2.gid2 }, mvHd2.lead2.key, form(mvHd2.code2), "198.51.100.126"));
  check("hidden: nor after moving a second time (real moves)", mvHd2.ok && x.status === 409 && /took this group out/.test(String(x.body?.error)));
  // (Fable) under the team's review: same, so moving can't dodge a review
  const Rv = await makeGroup(1);
  const rvlid = await listIt(Rv, "198.51.100.135");
  db.raw.prepare("UPDATE group_listings SET status = 'review' WHERE lid = ?").run(rvlid);
  const mvRv = await realMove(Rv);
  x = await J(await PUT({ gid: mvRv.gid2 }, mvRv.lead2.key, form(mvRv.code2), "198.51.100.136"));
  check("review: a group that moved away from a listing under review can't be listed fresh", x.status === 409 && /still looking at it/.test(String(x.body?.error)));
  // past the hour, the review row isn't dropped and hands out nothing; if the team restores it, the next join drops it
  now += 2 * 3600_000;
  db.raw.prepare("UPDATE group_listings SET stats_at = NULL WHERE lid = ?").run(rvlid);
  await listOpen(req("/api/groups/open?x=review"), env);
  x = await J(await joinOpen(req(`/api/groups/open/${rvlid}/join`, { method: "POST", ip: "198.51.100.142" }), rvlid, env));
  check("review, moved, past the hour: the row stays (still blocking) and no code is handed out", !!rowOf(rvlid) && x.status === 404 && !JSON.stringify(x.body).includes(Rv.code));
  db.raw.prepare("UPDATE group_listings SET status = 'listed', mod_at = ? WHERE lid = ?").run(new Date(now).toISOString(), rvlid);
  x = await J(await joinOpen(req(`/api/groups/open/${rvlid}/join`, { method: "POST", ip: "198.51.100.143" }), rvlid, env));
  check("review restored by the team: the next join hands out nothing and drops it (moved)", x.status === 404 && !rowOf(rvlid) && !JSON.stringify(x.body).includes(Rv.code));
  // a long chain: 12 moves back to a hidden listing (past the old limit of 8) is still caught; past HIDDEN_HOPS it isn't
  const chain = async (hops: number) => {
    const ids: string[] = [];
    for (let i = 0; i <= hops; i++) ids.push((await deriveKeys(newCode(), "group")).id);
    db.raw
      .prepare("INSERT INTO group_listings (lid, gid, code, site, name, tradition, description, status, created, updated) VALUES (?, ?, NULL, 'scriptures', 'x', ?, '', 'hidden', ?, ?)")
      .run(secret().slice(0, 16), ids[0], tradition, new Date(now).toISOString(), new Date(now).toISOString());
    const top = await P();
    for (let i = 1; i <= hops; i++) await bucket.put(`group/${ids[i]}/roles`, enc({ owner: i === hops ? top.id : (await P()).id, mods: {}, joined: {}, at: now, from: ids[i - 1] }));
    const code = newCode();
    return { top, ids, code };
  };
  {
    const c = await chain(12);
    // the top group: a real group whose roles came from the chain
    const T = await makeGroup(1);
    await bucket.put(`group/${T.gid}/roles`, enc({ owner: T.ids[0], mods: {}, joined: {}, at: now, from: c.ids[12] }));
    x = await J(await PUT(T, T.keys[0], form(T.code), "198.51.100.138"));
    check("hidden 12 moves back: still refused (more than the old 8)", x.status === 409 && /took this group out/.test(String(x.body?.error)));
    const c2 = await chain(HIDDEN_HOPS + 1);
    const T2 = await makeGroup(1);
    await bucket.put(`group/${T2.gid}/roles`, enc({ owner: T2.ids[0], mods: {}, joined: {}, at: now, from: c2.ids[HIDDEN_HOPS + 1] }));
    x = await J(await PUT(T2, T2.keys[0], form(T2.code), "198.51.100.139"));
    check(`(documented limit) hidden more than ${HIDDEN_HOPS} moves back isn't followed`, x.status === 200);
  }
  const fresh = await makeGroup(1);
  x = await J(await PUT(fresh, fresh.keys[0], form(fresh.code), "198.51.100.127"));
  check("(a group that didn't come from a hidden one still lists)", x.status === 200);

  // the new group already has a listing of its own: refused, nothing changes
  const D = await makeGroup(1);
  const dlid = await listIt(D, "198.51.100.128");
  const mvD = await realMove(D);
  db.raw
    .prepare("INSERT INTO group_listings (lid, gid, code, site, name, tradition, description, status, created, updated) VALUES ('ffffffffffffffff', ?, NULL, 'scriptures', 'x', ?, '', 'listed', ?, ?)")
    .run(mvD.gid2, tradition, new Date(now).toISOString(), new Date(now).toISOString());
  x = await MOVE(D, D.keys[0], mvD.lead2.key, { action: "move", to: mvD.gid2, code: D.code, code2: mvD.code2 }, "198.51.100.129");
  check("follow: the new group already listed: refused (409), the old row as it was", x.status === 409 && rowOf(dlid)?.gid === D.gid);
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
