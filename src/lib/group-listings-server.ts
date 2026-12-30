/**
 * The open groups directory, server side (Social phase 1, hub 8b52699996be4a81; src/lib/open-groups.ts has the shared
 * rules and numbers). The routes under src/app/api/group/[gid]/listing and src/app/api/groups/open are thin wrappers
 * around the handlers here, which take their bindings as an argument so scripts/test-group-listings.mts can run them on
 * a fake bucket and database.
 *
 * Data: D1 (STATS_DB) tables group_listings, group_listing_reports, group_listing_joins, group_listing_creates and
 * group_listing_meta (data/groups/listings.sql), made here the first time they're needed (CREATE TABLE IF NOT EXISTS,
 * once per isolate), so no manual migration is needed. A group's numbers (members, last active, when its leader was last
 * there) come only from the sync bucket's key list and object times (and its plain roles file): nothing encrypted is
 * opened.
 *
 *   GET    /api/group/<gid>/listing   a member sees whether their group is listed (x-member-key)
 *   PUT    /api/group/<gid>/listing   the leader lists it or updates it: { code, name, tradition, work, book, plan,
 *                                     description }; the gid is worked out again from the code and must match
 *   DELETE /api/group/<gid>/listing   the leader or a co-leader takes it out of the directory
 *   POST   /api/group/<gid>/listing   (Dec 23) { action: "move", code, code2 }: the listing follows the group to its new
 *                                     code (moveListing)
 *   GET    /api/groups/open           the directory (never a code or a gid)
 *   POST   /api/groups/open/<lid>/join    the code, to at most LISTING.joinsPerHour different people in any 60 minutes
 *                                         per listing
 *   POST   /api/groups/open/<lid>/report  a report; LISTING.reviewAt different people in LISTING.reviewDays days put the
 *                                         listing up for the team's review
 *   POST   /api/group/<gid>/chat/report   (Dec 22) a member reports one chat message (reportMessage); any group
 *
 * People are told apart (for limits and counting, never stored as an address) by ip64: an IPv4 address, or the first 4
 * hextets (the /64 network) of an IPv6 one, since one IPv6 user can use a whole /64. Hashes mix it with a random salt.
 *
 * Known and accepted (security review, Nov 30): the salt lives in the database (group_listing_meta), not in a secret, so
 * someone who could read the database could test guessed addresses against the hashes; and the Workers rate limiters
 * "fail open" (a limiter error lets the request through; that's the platform's behaviour).
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { HEX64, json, sha256hex, type Bucket } from "./sync-server";
import { MOVING_PREFIX, readRoles, rolesMv } from "./group-roles-server";
import { isRemoved, MOVE_RELIST_GRACE_MS, MOVED_SERVER_TEXT } from "./group-removal";
import { readTombstones, recordFor } from "./group-server";
import { catalog, findBook, sideOfWork } from "./catalog";
import { LIBRARY_SHELVES, SITE_SIDE, type Side } from "./site";
import { cleanText, publicTextProblem } from "./text-guard";
import { ALLOW_EXISTING_GROUPS, LID, LISTING, MESSAGE_REPORT_REASONS, MESSAGE_TEXT_MAX, MSG_ID, PLAN_ID, REPORT_REASONS, type ListingStatus, type OwnListing, type PublicListing } from "./open-groups";

type Row = Record<string, unknown>;
export type D1Result = { meta?: { changes?: number } };
export type D1Stmt = { bind(...v: unknown[]): D1Stmt; run(): Promise<D1Result>; first<T = Row>(): Promise<T | null>; all<T = Row>(): Promise<{ results: T[] }> };
/** batch: the statements in one transaction, each one's result in order. */
export type D1 = { prepare(q: string): D1Stmt; batch(s: D1Stmt[]): Promise<D1Result[]> };
type Limiter = { limit(o: { key: string }): Promise<{ success: boolean }> };
/** `site` and `now` are for tests; on Cloudflare they're this build's site and the clock. */
export type ListingsEnv = { SYNC?: Bucket; STATS_DB?: D1; SYNC_LIMIT?: Limiter; DIRECTORY_LIMIT?: Limiter; site?: Side; now?: () => number };

export function listingsEnv(): ListingsEnv {
  try {
    return getCloudflareContext().env as unknown as ListingsEnv;
  } catch {
    return {}; // not on Cloudflare
  }
}

/**
 * The tables (the same statements as data/groups/listings.sql and the hub's copy in hub/src/index.ts; the test checks
 * that the three agree).
 */
export const LISTINGS_DDL = [
  "CREATE TABLE IF NOT EXISTS group_listings (lid TEXT PRIMARY KEY, gid TEXT NOT NULL UNIQUE, code TEXT, site TEXT NOT NULL, name TEXT NOT NULL, tradition TEXT NOT NULL, work TEXT, book TEXT, plan TEXT, description TEXT NOT NULL DEFAULT '', members INTEGER NOT NULL DEFAULT 0, last_active TEXT, owner_seen TEXT, stats_at TEXT, status TEXT NOT NULL DEFAULT 'listed', reports INTEGER NOT NULL DEFAULT 0, mod_note TEXT, mod_by TEXT, mod_at TEXT, created TEXT NOT NULL, updated TEXT NOT NULL, creator TEXT, auto_review TEXT)",
  "CREATE INDEX IF NOT EXISTS group_listings_list ON group_listings (site, status, last_active)",
  "CREATE INDEX IF NOT EXISTS group_listings_stats ON group_listings (stats_at)",
  "CREATE TABLE IF NOT EXISTS group_listing_reports (id TEXT PRIMARY KEY, lid TEXT NOT NULL, received TEXT NOT NULL, reason TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', who TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new')",
  "CREATE INDEX IF NOT EXISTS group_listing_reports_lid ON group_listing_reports (lid, status, received)",
  "CREATE UNIQUE INDEX IF NOT EXISTS group_listing_reports_who ON group_listing_reports (lid, who)",
  "CREATE TABLE IF NOT EXISTS group_listing_joins (lid TEXT NOT NULL, who TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (lid, who))",
  "CREATE INDEX IF NOT EXISTS group_listing_joins_at ON group_listing_joins (lid, at)",
  "CREATE TABLE IF NOT EXISTS group_listing_creates (creator TEXT NOT NULL, site TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (creator, site, day))",
  "CREATE INDEX IF NOT EXISTS group_listing_creates_day ON group_listing_creates (site, day)",
  "CREATE TABLE IF NOT EXISTS group_listing_meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)",
  // (Dec 22) reported chat messages, any group, listed or not: see reportMessage
  "CREATE TABLE IF NOT EXISTS group_message_reports (id TEXT PRIMARY KEY, gid TEXT NOT NULL, msg TEXT NOT NULL, ct_hash TEXT NOT NULL, whisper INTEGER NOT NULL DEFAULT 0, received TEXT NOT NULL, reason TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', text TEXT, who TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new')",
  "CREATE INDEX IF NOT EXISTS group_message_reports_new ON group_message_reports (status, received)",
  "CREATE UNIQUE INDEX IF NOT EXISTS group_message_reports_who ON group_message_reports (gid, msg, who)",
  // (Dec 29, Fable follow-up) a report of a message its sender took back: that sender's anonymous member number, from
  // the take-back record (which ages out after 90 days), kept as long as the report is (see reportMessage)
  "CREATE TABLE IF NOT EXISTS group_message_report_senders (report TEXT PRIMARY KEY, sender TEXT NOT NULL)",
];

let ready: Promise<unknown> | null = null;
export function ensureListings(db: D1) {
  ready ??= db.batch(LISTINGS_DDL.map((q) => db.prepare(q))).catch((e) => {
    ready = null; // tried again next time
    throw e;
  });
  return ready;
}
/** (tests: a fresh database) */
export const resetListingsForTests = () => {
  ready = null;
  salt = null;
};

const enc = (s: string) => new TextEncoder().encode(s);
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const randomHex = (bytes: number) => hex(crypto.getRandomValues(new Uint8Array(bytes)).buffer as ArrayBuffer);

/** A group code exactly as the app keeps it (Crockford base32, five groups of five). */
const CODE = /^[0-9A-HJKMNP-TV-Z]{5}(-[0-9A-HJKMNP-TV-Z]{5}){4}$/;
/**
 * The group's storage id from its code: the same HKDF as deriveKeys(code, "group") in src/lib/secret-code.ts (the test
 * checks they agree). Null if it isn't a code.
 */
export async function gidFromCode(code: string): Promise<string | null> {
  if (!CODE.test(code)) return null;
  const base = await crypto.subtle.importKey("raw", enc(code.replace(/-/g, "")), "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc("versesacross-group-v1"), info: enc("id") }, base, 256);
  return hex(bits);
}

/** An IPv4 address as it is; an IPv6 one cut to its /64 network (the first 4 hextets), so one person is one key. */
export function ip64(ip: string): string {
  const a = ip.trim().toLowerCase();
  const mapped = /^::ffff:(\d{1,3}(\.\d{1,3}){3})$/.exec(a); // an IPv4 address written as IPv6 is that IPv4 address
  if (mapped) return mapped[1];
  if (!a.includes(":")) return a;
  const [head, tail] = a.split("::");
  const h = head ? head.split(":") : [];
  const t = a.includes("::") && tail ? tail.split(":") : [];
  const full = a.includes("::") ? [...h, ...Array<string>(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  return `${full
    .slice(0, 4)
    .map((x) => x.replace(/^0+(?=.)/, "") || "0")
    .join(":")}::/64`;
}
const personOf = (request: Request) => ip64(request.headers.get("cf-connecting-ip") ?? "local");

export type GroupStats = {
  members: number;
  /** YYYY-MM-DD, or null with nothing stored. */
  lastActive: string | null;
  /** When the leader's card was last written (ISO); null: no leader, or the leader's card is gone. */
  ownerSeen: string | null;
  owner: string | null;
  mods: Record<string, number>;
  cards: Set<string>;
  chat: boolean;
  /** (Dec 23, step 2) the group moved to a new code: it can't be listed under this one. */
  moved: boolean;
  /** (Dec 23, step 4) when it moved (null: it didn't) */
  movedAt: number | null;
  /** (Dec 23, step 4) a group that a move made: the old gid it came from */
  from: string | null;
};

/** A group's numbers from the bucket's key list and times (plus its plain roles file). Nothing encrypted is opened. */
export async function groupStats(bucket: Bucket, gid: string): Promise<GroupStats> {
  const prefix = `group/${gid}/`;
  const { objects } = await bucket.list({ prefix, limit: 60 });
  let last = 0;
  const cards = new Map<string, number>();
  for (const o of objects) {
    const id = o.key.slice(prefix.length);
    const t = new Date(o.uploaded).getTime();
    last = Math.max(last, t);
    if (HEX64.test(id)) cards.set(id, t);
  }
  const chat = await bucket.head(`groupchat/${gid}`);
  if (chat) last = Math.max(last, new Date(chat.uploaded).getTime());
  const roles = objects.length ? await readRoles(bucket, gid) : null;
  const owner = roles?.roles.owner ?? null;
  const ownerAt = owner ? cards.get(owner) : undefined;
  return {
    members: cards.size,
    lastActive: last ? new Date(last).toISOString().slice(0, 10) : null,
    ownerSeen: ownerAt ? new Date(ownerAt).toISOString() : null,
    owner,
    mods: roles?.roles.mods ?? {},
    cards: new Set(cards.keys()),
    chat: !!chat,
    moved: !!roles?.roles.moved,
    movedAt: roles?.roles.moved?.at ?? null,
    from: roles?.roles.from ?? null,
  };
}

const AWAY = 30 * 86_400_000;
/**
 * Why a listing should go (housekeeping), or null: nobody left, the leader's card is gone, the leader is away 30 days,
 * or (Dec 23, step 2) the group moved to a new code (its old code would only lead to "moved"). (Dec 23, step 4) A move
 * isn't a broken or abandoned group: for MOVE_RELIST_GRACE_MS after it the listing is kept, so the leader's app can
 * move it to the new code (moveListing); joining from it is refused meanwhile (joinOpen). Only after that does it go,
 * which is the fallback when the leader's app couldn't move it. (movedAt unknown: it goes.)
 */
export function dropReason(s: Pick<GroupStats, "members" | "ownerSeen"> & { moved?: boolean; movedAt?: number | null }, now: number): string | null {
  if (s.moved) return movingNow(s, now) ? null : "moved";
  if (s.members === 0) return "empty";
  if (!s.ownerSeen) return "no leader";
  if (Date.parse(s.ownerSeen) < now - AWAY) return "leader away";
  return null;
}

/** (Dec 23, step 4) Moved within the last MOVE_RELIST_GRACE_MS: its listing waits for the leader's app to move it. */
export const movingNow = (s: { moved?: boolean; movedAt?: number | null }, now: number) =>
  !!s.moved && typeof s.movedAt === "number" && now - s.movedAt >= 0 && now - s.movedAt < MOVE_RELIST_GRACE_MS;

const iso = (t: number) => new Date(t).toISOString();
const clock = (env: ListingsEnv) => (env.now ? env.now() : Date.now());
const siteOf = (env: ListingsEnv): Side => env.site ?? SITE_SIDE;
async function limited(limiter: Limiter | undefined, key: string) {
  return !!limiter && !(await limiter.limit({ key }).catch(() => ({ success: true }))).success; // (fails open: see the top)
}
const tooMany = () => json({ error: "Too many requests. Please wait a minute." }, 429);
/**
 * (Fable, Dec 29, round 3) Take-backs (DELETE /api/group/<gid>/chat) counted per network too, on top of the per-sender
 * and per-group caps in group-server.ts deleteChat: the same limiter and key style as the directory's (20 a minute).
 */
export const takeBackLimited = (request: Request, env: ListingsEnv) => limited(env.DIRECTORY_LIMIT, `takeback:${personOf(request)}`);
/**
 * (Dec 29, Fable follow-up) Chat posts (POST /api/group/<gid>/chat) per network: the same limiter (20 a minute), on top
 * of the per-member cap in group-server.ts postChat (CHAT_POSTS_PER_HOUR), since member ids are free to make.
 */
// (A shared network, such as a church's or a school's Wi-Fi, or a phone carrier's shared address, shares one count: a
// whole room chatting at once could meet it. Left at 20 a minute on purpose; the app shows the plain 429 message.)
export const chatPostLimited = (request: Request, env: ListingsEnv) => limited(env.DIRECTORY_LIMIT, `chatpost:${personOf(request)}`);

/**
 * A request body as text, at most `max` bytes: refused while reading (no content-length needed), so a huge body is
 * never held in memory. Null when it's too large.
 */
export async function readCapped(request: Request, max: number): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > max) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.byteLength;
  }
  return new TextDecoder().decode(all);
}

/**
 * A listing goes, with its reports and join counts. (Callers pass only listed rows. A row under the team's review is
 * never dropped here: a moved group's review row stays, its code never handed out since joins need 'listed', and it
 * keeps blocking a fresh listing of the new group (hiddenBefore). If the team restores it, the next join drops it.)
 */
const dropRow = (db: D1, lid: string) =>
  db.batch([
    db.prepare("DELETE FROM group_listings WHERE lid = ? AND status != 'hidden'").bind(lid),
    db.prepare("DELETE FROM group_listing_reports WHERE lid = ? AND NOT EXISTS (SELECT 1 FROM group_listings WHERE lid = ?)").bind(lid, lid),
    db.prepare("DELETE FROM group_listing_joins WHERE lid = ? AND NOT EXISTS (SELECT 1 FROM group_listings WHERE lid = ?)").bind(lid, lid),
  ]);

/** Work out a listing's numbers again and save them; a listing whose group is empty or whose leader left goes. */
async function refreshRow(env: ListingsEnv, db: D1, row: { lid: string; gid: string; status: string }) {
  const s = await groupStats(env.SYNC!, row.gid);
  const now = clock(env);
  // (a hidden listing is kept, so the group can't be listed again by leaving and coming back)
  const why = dropReason(s, now);
  if (why && row.status !== "hidden") {
    await dropRow(db, row.lid);
    return null;
  }
  await db
    .prepare("UPDATE group_listings SET members = ?, last_active = ?, owner_seen = ?, stats_at = ? WHERE lid = ?")
    .bind(s.members, s.lastActive, s.ownerSeen, iso(now), row.lid)
    .run();
  return s;
}

/** Old bookkeeping out: reports (of listings and of chat messages) over 90 days old, join counts over 2 hours old, other days' create counts. */
export async function pruneListings(db: D1, now: number) {
  await db.batch([
    db.prepare("DELETE FROM group_listing_reports WHERE received < ?").bind(iso(now - LISTING.reportKeepDays * 86_400_000)),
    db.prepare("DELETE FROM group_message_reports WHERE received < ?").bind(iso(now - LISTING.reportKeepDays * 86_400_000)),
    db.prepare("DELETE FROM group_message_report_senders WHERE report NOT IN (SELECT id FROM group_message_reports)"),
    // (and each listing's count of open reports again, after the old ones went)
    db.prepare("UPDATE group_listings SET reports = (SELECT COUNT(*) FROM group_listing_reports r WHERE r.lid = group_listings.lid AND r.status = 'new') WHERE reports > 0"),
    db.prepare("DELETE FROM group_listing_joins WHERE at < ?").bind(iso(now - LISTING.joinKeepMin * 60_000)),
    db.prepare("DELETE FROM group_listing_creates WHERE day < ?").bind(iso(now).slice(0, 10)),
  ]);
}

/* ---------------- A group's own listing ---------------- */

const OWN_COLS = "lid, name, tradition, work, book, plan, description, members, last_active, status, (code IS NOT NULL) AS has_code";
type OwnRow = { lid: string; name: string; tradition: string; work: string | null; book: string | null; plan: string | null; description: string; members: number; last_active: string | null; status: ListingStatus; has_code: number };
const own = (r: OwnRow): OwnListing => ({
  lid: r.lid,
  name: r.name,
  tradition: r.tradition,
  work: r.work,
  book: r.book,
  plan: r.plan,
  description: r.description,
  members: Number(r.members),
  lastActive: r.last_active,
  status: r.status,
  listed: r.status === "listed" && !!Number(r.has_code),
});

/** The caller's member id, the bucket and the database; or an error response. */
async function memberContext(request: Request, gid: string, env: ListingsEnv) {
  if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
  if (await limited(env.SYNC_LIMIT, personOf(request))) return tooMany();
  if (!env.SYNC || !env.STATS_DB) return json({ error: "The open groups directory isn’t set up on this server." }, 503);
  const key = request.headers.get("x-member-key") ?? "";
  if (key.length < 32) return json({ error: "Not allowed" }, 403);
  const me = await sha256hex(key);
  await ensureListings(env.STATS_DB);
  return { me, bucket: env.SYNC, db: env.STATS_DB };
}

/** GET: whether this group is listed, for anyone in it (so every member can see it's in the directory). */
export async function getListing(request: Request, gid: string, env: ListingsEnv): Promise<Response> {
  const c = await memberContext(request, gid, env);
  if (c instanceof Response) return c;
  const s = await groupStats(c.bucket, gid);
  if (!s.cards.has(c.me)) return json({ error: "You're not in this group." }, 403);
  const row = await c.db.prepare(`SELECT ${OWN_COLS} FROM group_listings WHERE gid = ?`).bind(gid).first<OwnRow>();
  if (row && !dropReason(s, clock(env)))
    await c.db
      .prepare("UPDATE group_listings SET members = ?, last_active = ?, owner_seen = ?, stats_at = ? WHERE gid = ?")
      .bind(s.members, s.lastActive, s.ownerSeen, iso(clock(env)), gid)
      .run();
  const role = s.owner === c.me ? "owner" : c.me in s.mods ? "mod" : "member";
  return json({ listing: row ? { ...own(row), members: s.members, lastActive: s.lastActive } : null, role, members: s.members, chat: s.chat, allowExisting: ALLOW_EXISTING_GROUPS });
}

/** The traditions (or Library shelves) a listing can name on this site. */
export function traditionsFor(site: Side) {
  return catalog.religions.filter((r) => LIBRARY_SHELVES.has(r.id) === (site === "library")).map((r) => r.id);
}

/** The leader's form, checked and tidied; or what's wrong with it. */
export function cleanListing(b: Row, site: Side): { ok: true; v: { name: string; tradition: string; work: string | null; book: string | null; plan: string | null; description: string } } | { ok: false; error: string } {
  const name = cleanText(b.name, LISTING.name);
  if (!name) return { ok: false, error: "Give the group a name." };
  if (!/[\p{L}\p{N}]/u.test(name)) return { ok: false, error: "Give the group a name with letters or numbers in it." };
  const description = cleanText(b.description, LISTING.description, true);
  const problem = publicTextProblem(name, "name") ?? publicTextProblem(description, "description");
  if (problem) return { ok: false, error: problem };
  const tradition = typeof b.tradition === "string" ? b.tradition : "";
  if (!traditionsFor(site).includes(tradition)) return { ok: false, error: site === "library" ? "Pick a shelf." : "Pick a tradition." };
  let work: string | null = null;
  let book: string | null = null;
  if (b.work != null || b.book != null) {
    if (typeof b.work !== "string" || typeof b.book !== "string" || !findBook(b.work, b.book) || sideOfWork(b.work) !== site) return { ok: false, error: "That book isn't on this site." };
    work = b.work;
    book = b.book;
  }
  const plan = b.plan == null || b.plan === "" ? null : typeof b.plan === "string" && PLAN_ID.test(b.plan) ? b.plan : undefined;
  if (plan === undefined) return { ok: false, error: "Unknown reading plan." };
  return { ok: true, v: { name, tradition, work, book, plan, description } };
}

/**
 * (Dec 23, step 4) Whether the team hid (or is reviewing) the listing of a group this one moved from, following `from`
 * back up to HIDDEN_HOPS moves, so moving again doesn't get round it either. A brand-new group can always be listed;
 * this only stops a move undoing a hide. (Known: a chain longer than HIDDEN_HOPS gets past it; each move takes the
 * leader's whole group along, so it's a lot of work for what a fresh group gives anyway.)
 */
export const HIDDEN_HOPS = 32;
async function hiddenBefore(bucket: Bucket, db: D1, from: string): Promise<boolean> {
  let gid: string | null = from;
  for (let hop = 0; gid && hop < HIDDEN_HOPS; hop++) {
    if (await db.prepare("SELECT 1 AS y FROM group_listings WHERE gid = ? AND status IN ('hidden', 'review')").bind(gid).first()) return true;
    gid = (await readRoles(bucket, gid))?.roles.from ?? null;
  }
  return false;
}

/** PUT: the leader lists the group, or updates its listing. */
export async function putListing(request: Request, gid: string, env: ListingsEnv): Promise<Response> {
  const c = await memberContext(request, gid, env);
  if (c instanceof Response) return c;
  const person = personOf(request);
  if (await limited(env.DIRECTORY_LIMIT, `publish:${person}`)) return tooMany();
  const raw = await readCapped(request, LISTING.bodyMax);
  if (raw === null) return json({ error: "Too large" }, 413);
  let b: Row;
  try {
    b = JSON.parse(raw);
    if (!b || typeof b !== "object") throw new Error();
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  // the code must be this group's: worked out again here exactly as the app does it
  if ((await gidFromCode(typeof b.code === "string" ? b.code : "")) !== gid) return json({ error: "That code isn't this group's." }, 403);
  const s = await groupStats(c.bucket, gid);
  if (s.moved) return json({ error: MOVED_SERVER_TEXT, moved: true }, 409);
  if (!s.owner || s.owner !== c.me) return json({ error: "Only the group leader can list the group." }, 403);
  if (!s.ownerSeen) return json({ error: "Open the group once, then try again." }, 409);
  const site = siteOf(env);
  const f = cleanListing(b, site);
  if (!f.ok) return json({ error: f.error }, 400);
  const now = clock(env);
  const t = iso(now);
  const day = t.slice(0, 10);
  const code = b.code as string;
  const existing = await c.db.prepare("SELECT lid, status, updated FROM group_listings WHERE gid = ?").bind(gid).first<{ lid: string; status: ListingStatus; updated: string }>();
  if (existing?.status === "hidden") return json({ error: "The team took this group out of the directory, so it can't be listed again." }, 409);
  // (Dec 23, step 4) a group a move made: if the team hid the group it came from, moving doesn't get round that
  if (!existing && s.from && (await hiddenBefore(c.bucket, c.db, s.from)))
    return json({ error: "The team took this group out of the directory, or is still looking at it, so it can't be listed again." }, 409);
  if (existing && now - Date.parse(existing.updated) < LISTING.updateGapSec * 1000) return json({ error: "Saved a moment ago. Try again in half a minute." }, 429);
  const v = f.v;
  if (!existing) {
    if (!ALLOW_EXISTING_GROUPS && (s.members > 1 || s.chat)) return json({ error: "Only a new group can be open. Start a fresh open group instead." }, 403);
    // Every limit is checked inside the INSERT itself (one transaction with the day's count), so requests at the same
    // moment can't slip past a check made just before (security re-review, Nov 30). The reads first are only for a
    // friendly message.
    //  - one person (network): at most LISTING.newPerDay new listings a day
    //  - the site: past LISTING.siteNewPerDay new listings in a day, new ones wait for the team (status review), and
    //    once LISTING.reviewQueueMax are waiting, more are refused
    //  - the site: at most LISTING.cap listed or waiting
    // The creator hash is kept only in group_listing_creates, for the day; the listing's own `creator` stays NULL.
    const creator = await sha256hex(`${person}|${day}|${await saltOf(c.db)}`);
    const tooManyToday = () => json({ error: `You've listed ${LISTING.newPerDay} groups today, or many groups are waiting for the team. Please try again tomorrow.` }, 429);
    const mine = await c.db.prepare("SELECT n FROM group_listing_creates WHERE creator = ? AND site = ? AND day = ?").bind(creator, site, day).first<{ n: number }>();
    if (Number(mine?.n ?? 0) >= LISTING.newPerDay) return tooManyToday();
    const lid = randomHex(8);
    const SITE_TODAY = "(SELECT COALESCE(SUM(n), 0) FROM group_listing_creates WHERE site = ? AND day = ?)";
    const [ins] = await c.db.batch([
      c.db
        .prepare(
          `INSERT INTO group_listings (lid, gid, code, site, name, tradition, work, book, plan, description, members, last_active, owner_seen, stats_at, status, created, updated, creator) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ${SITE_TODAY} >= ? THEN 'review' ELSE 'listed' END, ?, ?, NULL WHERE (SELECT COUNT(*) FROM group_listings WHERE site = ? AND status IN ('listed', 'review')) < ? AND COALESCE((SELECT n FROM group_listing_creates WHERE creator = ? AND site = ? AND day = ?), 0) < ? AND (${SITE_TODAY} < ? OR (SELECT COUNT(*) FROM group_listings WHERE site = ? AND status = 'review') < ?) ON CONFLICT(gid) DO NOTHING`,
        )
        .bind(
          ...[lid, gid, code, site, v.name, v.tradition, v.work, v.book, v.plan, v.description, s.members, s.lastActive, s.ownerSeen, t],
          ...[site, day, LISTING.siteNewPerDay, t, t],
          ...[site, LISTING.cap],
          ...[creator, site, day, LISTING.newPerDay],
          ...[site, day, LISTING.siteNewPerDay, site, LISTING.reviewQueueMax],
        ),
      c.db
        .prepare("INSERT INTO group_listing_creates (creator, site, day, n) SELECT ?, ?, ?, 1 WHERE EXISTS (SELECT 1 FROM group_listings WHERE lid = ?) ON CONFLICT(creator, site, day) DO UPDATE SET n = n + 1")
        .bind(creator, site, day, lid),
    ]);
    // (confirmed by reading the row back, not by the change count alone)
    const inserted = !!ins?.meta?.changes && !!(await c.db.prepare("SELECT 1 AS y FROM group_listings WHERE lid = ?").bind(lid).first());
    if (!inserted) {
      if (await c.db.prepare("SELECT lid FROM group_listings WHERE gid = ?").bind(gid).first()) return json({ error: "Someone saved this listing just now. Try again." }, 409);
      const n = await c.db.prepare("SELECT COUNT(*) AS n FROM group_listings WHERE site = ? AND status IN ('listed', 'review')").bind(site).first<{ n: number }>();
      if (Number(n?.n ?? 0) >= LISTING.cap) return json({ error: "The directory is full right now. Please try again later." }, 503);
      return tooManyToday();
    }
  } else {
    // compare-and-set on `updated`: two saves at once, only one goes through
    const res = await c.db
      .prepare(
        // new words (name or description): the team's earlier decision no longer covers them, so reports can put it
        // up for review again (mod_at cleared; the right-hand sides see the old row)
        "UPDATE group_listings SET mod_at = CASE WHEN name != ? OR description != ? THEN NULL ELSE mod_at END, code = ?, site = ?, name = ?, tradition = ?, work = ?, book = ?, plan = ?, description = ?, members = ?, last_active = ?, owner_seen = ?, stats_at = ?, updated = ? WHERE gid = ? AND updated = ? AND status != 'hidden'",
      )
      .bind(v.name, v.description, code, site, v.name, v.tradition, v.work, v.book, v.plan, v.description, s.members, s.lastActive, s.ownerSeen, t, t, gid, existing.updated)
      .run();
    if (!res.meta?.changes) return json({ error: "Someone saved this listing just now. Try again." }, 409);
  }
  const row = await c.db.prepare(`SELECT ${OWN_COLS} FROM group_listings WHERE gid = ?`).bind(gid).first<OwnRow>();
  return json({ ok: true, listing: row ? own(row) : null });
}

/** DELETE: the leader or a co-leader takes the group out of the directory (its code is forgotten here). */
export async function deleteListing(request: Request, gid: string, env: ListingsEnv): Promise<Response> {
  const c = await memberContext(request, gid, env);
  if (c instanceof Response) return c;
  const s = await groupStats(c.bucket, gid);
  if (!s.owner || (s.owner !== c.me && !(c.me in s.mods))) return json({ error: "Only the group leader and co-leaders can take the group out of the directory." }, 403);
  // a listing with open reports, or under the team's review, is kept (without its code), so it can't dodge a review
  await c.db.prepare("UPDATE group_listings SET code = NULL, updated = ? WHERE gid = ?").bind(iso(clock(env)), gid).run();
  const row = await c.db.prepare("SELECT lid FROM group_listings WHERE gid = ? AND status = 'listed' AND reports = 0").bind(gid).first<{ lid: string }>();
  if (row) await dropRow(c.db, row.lid);
  return json({ ok: true });
}

/**
 * POST /api/group/<gid>/listing { action: "move", to } (Dec 23, docs/group-member-removal-plan.md step 4): a group moved
 * to a new code, and its leader's app moves the listing with it, so the directory hands out the new code. Sent with
 * x-member-key (the leader's secret in the OLD group) and x-new-member-key (theirs in the new one). (Fable, Dec 23) The
 * codes go only when the listing holds a code: the first request has none, and an open listing answers 409
 * { needCode: true }; the app then sends { to, code, code2 }, both worked out again here to the two gids. A listing
 * with no code (unlisted, kept for its reports) moves without the server ever seeing the new code. Checked: the old
 * group has moved and the caller led it; the new group came from this one (`from`), the caller leads it, and
 * it is the move that stood (its roles' `mv`, or the move's note, names the old roles' `moved.n`); the listing isn't
 * hidden, and the new group has none. The row keeps its lid, reports and join counts; only its gid and code change.
 *
 * What the server learns: nothing new. A listed group's code was already stored here (it's what the directory hands
 * out); now the new code is stored in its place and the old one is forgotten. A listing whose code was already taken
 * out (the leader unlisted it, but reports kept the row) moves without any code, and stays unlisted. Within
 * MOVE_RELIST_GRACE_MS of the move the old listing waits for this; after that it's dropped (the fallback).
 */
export async function moveListing(request: Request, gid: string, env: ListingsEnv): Promise<Response> {
  const c = await memberContext(request, gid, env);
  if (c instanceof Response) return c;
  if (await limited(env.DIRECTORY_LIMIT, `publish:${personOf(request)}`)) return tooMany();
  const raw = await readCapped(request, 1000);
  if (raw === null) return json({ error: "Too large" }, 413);
  let b: Row;
  try {
    b = JSON.parse(raw);
    if (!b || typeof b !== "object") throw new Error();
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  if (b.action !== "move") return json({ error: "Unknown action" }, 400);
  // (Fable, Dec 23) the new group by its gid; the codes come only when the listing holds a code (it's open), and only
  // after the server asks for them (needCode), so a group that isn't open never sends its new code here
  const to = typeof b.to === "string" && HEX64.test(b.to) ? b.to : "";
  if (!to || to === gid) return json({ error: "Bad request" }, 400);
  const withCodes = b.code !== undefined || b.code2 !== undefined;
  if (withCodes) {
    if ((await gidFromCode(typeof b.code === "string" ? b.code : "")) !== gid) return json({ error: "That code isn't this group's." }, 403);
    if ((await gidFromCode(typeof b.code2 === "string" ? b.code2 : "")) !== to) return json({ error: "That code isn't the new group's." }, 403);
  }
  const newKey = request.headers.get("x-new-member-key") ?? "";
  if (newKey.length < 32) return json({ error: "Not allowed" }, 403);
  const me2 = await sha256hex(newKey);
  const old = await readRoles(c.bucket, gid);
  if (!old?.roles.moved) return json({ error: "This group hasn't moved." }, 409);
  if (old.roles.owner !== c.me) return json({ error: "Only the group leader can move its listing." }, 403);
  const notTarget = () => json({ error: "That isn't the group this one moved to." }, 403);
  const r2 = await readRoles(c.bucket, to);
  if (!r2 || r2.roles.from !== gid || r2.roles.owner !== me2) return notTarget();
  const n = old.roles.moved.n;
  if ((await rolesMv(c.bucket, to)) !== n && !(await c.bucket.head(`${MOVING_PREFIX}${to}/${n}`))) return notTarget();
  const row = await c.db.prepare("SELECT lid, status, (code IS NOT NULL) AS has_code FROM group_listings WHERE gid = ?").bind(gid).first<{ lid: string; status: ListingStatus; has_code: number }>();
  if (!row) {
    // (sent twice: the first already moved it)
    const done = await c.db.prepare(`SELECT ${OWN_COLS} FROM group_listings WHERE gid = ?`).bind(to).first<OwnRow>();
    return done ? json({ ok: true, listing: own(done) }) : json({ error: "This group isn't in the directory.", listed: false }, 404);
  }
  if (row.status === "hidden") return json({ error: "The team took this group out of the directory, so it can't be listed again." }, 409);
  if (await c.db.prepare("SELECT 1 AS y FROM group_listings WHERE gid = ?").bind(to).first()) return json({ error: "The new group already has a listing." }, 409);
  const open = !!Number(row.has_code);
  // an open listing: the directory must hand out the new code, so it needs it (proven against both gids above)
  if (open && !withCodes) return json({ error: "Send the codes to move an open listing.", needCode: true }, 409);
  const s2 = await groupStats(c.bucket, to);
  const t = iso(clock(env));
  // compare-and-set on the old gid (and never a hidden row); the unique gid makes a second move to the same new group fail
  const res = await c.db
    .prepare(
      "UPDATE group_listings SET gid = ?, code = CASE WHEN code IS NULL THEN NULL ELSE ? END, members = ?, last_active = ?, owner_seen = ?, stats_at = ?, updated = ? WHERE lid = ? AND gid = ? AND status != 'hidden'",
    )
    // (a listing with no code stays without one: a code sent anyway isn't kept)
    .bind(to, open ? b.code2 : null, s2.members, s2.lastActive, s2.ownerSeen, t, t, row.lid, gid)
    .run()
    .catch(() => null);
  if (!res?.meta?.changes) return json({ error: "Someone saved this listing just now. Try again." }, 409);
  const moved = await c.db.prepare(`SELECT ${OWN_COLS} FROM group_listings WHERE lid = ?`).bind(row.lid).first<OwnRow>();
  return json({ ok: true, listing: moved ? own(moved) : null });
}

/* ---------------- The directory ---------------- */

const PUBLIC_COLS = "lid, name, tradition, work, book, plan, description, members, last_active, created";
const SLUG = /^[A-Za-z0-9_-]{1,60}$/;

/** GET /api/groups/open?tradition=&work=&book=&plan=&sort=active|new|members — never a code or a gid. */
export async function listOpen(request: Request, env: ListingsEnv): Promise<Response> {
  if (await limited(env.DIRECTORY_LIMIT, `list:${personOf(request)}`)) return tooMany();
  if (!env.SYNC || !env.STATS_DB) return json({ error: "The open groups directory isn’t set up on this server." }, 503);
  const db = env.STATS_DB;
  await ensureListings(db);
  const site = siteOf(env);
  const now = clock(env);
  // a few listings whose numbers are over an hour old are worked out again first (the hub does them all once a day)
  const stale = await db
    .prepare("SELECT lid, gid, status FROM group_listings WHERE site = ? AND status = 'listed' AND code IS NOT NULL AND (stats_at IS NULL OR stats_at < ?) ORDER BY stats_at LIMIT 10")
    .bind(site, iso(now - 3600_000))
    .all<{ lid: string; gid: string; status: string }>();
  await Promise.all(stale.results.map((r) => refreshRow(env, db, r).catch(() => null)));

  const q = new URL(request.url).searchParams;
  const where = ["site = ?", "status = 'listed'", "code IS NOT NULL", "members > 0", `members < ${LISTING.full}`];
  const args: unknown[] = [site];
  const filter = (col: string, v: string | null, ok: RegExp) => {
    if (v && ok.test(v)) {
      where.push(`${col} = ?`);
      args.push(v);
    }
  };
  filter("tradition", q.get("tradition"), SLUG);
  const work = q.get("work");
  filter("work", work, SLUG);
  if (work) filter("book", q.get("book"), SLUG);
  filter("plan", q.get("plan"), PLAN_ID);
  const order = q.get("sort") === "new" ? "created DESC" : q.get("sort") === "members" ? "members DESC, last_active DESC" : "last_active DESC, members DESC";
  const { results } = await db
    .prepare(`SELECT ${PUBLIC_COLS} FROM group_listings WHERE ${where.join(" AND ")} ORDER BY ${order} LIMIT 200`)
    .bind(...args)
    .all<{ lid: string; name: string; tradition: string; work: string | null; book: string | null; plan: string | null; description: string; members: number; last_active: string | null; created: string }>();
  const listings: PublicListing[] = results.map((r) => ({
    lid: r.lid,
    name: r.name,
    tradition: r.tradition,
    work: r.work,
    book: r.book,
    plan: r.plan,
    description: r.description,
    members: Number(r.members),
    lastActive: r.last_active,
    created: r.created.slice(0, 10), // the day only
  }));
  return Response.json({ listings }, { headers: { "cache-control": "public, max-age=60" } });
}

/**
 * POST /api/groups/open/<lid>/join: the group's code, to at most LISTING.joinsPerHour different people (ip64) in any 60
 * minutes per listing (a sliding window). The same person asking again within the hour gets it again without counting
 * twice, so a few repeat askers can't lock everyone else out. Who asked is kept as SHA-256(ip64 | lid | salt), with the
 * time, for about 2 hours (pruneListings), never the address.
 */
export async function joinOpen(request: Request, lid: string, env: ListingsEnv): Promise<Response> {
  if (!LID.test(lid)) return json({ error: "Not found" }, 404);
  const person = personOf(request);
  if (await limited(env.DIRECTORY_LIMIT, `join:${person}`)) return tooMany();
  if (!env.STATS_DB) return json({ error: "The open groups directory isn’t set up on this server." }, 503);
  const db = env.STATS_DB;
  await ensureListings(db);
  const row = await db
    .prepare("SELECT code, gid FROM group_listings WHERE lid = ? AND site = ? AND status = 'listed' AND code IS NOT NULL AND members < ?")
    .bind(lid, siteOf(env), LISTING.full)
    .first<{ code: string; gid: string }>();
  if (!row?.code) return json({ error: "This group isn't in the directory any more." }, 404);
  const now = clock(env);
  // (Dec 23, step 2) a group that moved to a new code: its old code leads nowhere new. (Step 4) Just after the move the
  // listing waits for the leader's app to move it to the new code, so joining is refused for now; after that it goes
  const moved = env.SYNC && row.gid ? (await readRoles(env.SYNC, row.gid))?.roles.moved : undefined;
  if (moved) {
    if (movingNow({ moved: true, movedAt: moved.at }, now)) return json({ error: "This group is moving to a new code. Please try again in a few minutes." }, 409);
    await dropRow(db, lid);
    return json({ error: "This group isn't in the directory any more." }, 404);
  }
  const since = iso(now - 3600_000);
  const who = await sha256hex(`${person}|${lid}|${await saltOf(db)}`);
  const counted = () => db.prepare("SELECT 1 AS y FROM group_listing_joins WHERE lid = ? AND who = ? AND at >= ?").bind(lid, who, since).first();
  if (!(await counted())) {
    // one statement: this person counts (again, after an hour) only while fewer than the limit have in the last 60 minutes
    await db
      .prepare(
        "INSERT INTO group_listing_joins (lid, who, at) SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM group_listing_joins WHERE lid = ? AND at >= ?) < ? ON CONFLICT(lid, who) DO UPDATE SET at = excluded.at",
      )
      .bind(lid, who, iso(now), lid, since, LISTING.joinsPerHour)
      .run();
    if (!(await counted())) return json({ error: "Lots of people are joining this group right now. Please try again in an hour." }, 429);
  }
  if (Math.random() < 0.05) await pruneListings(db, now).catch(() => {}); // (now and then)
  return json({ code: row.code });
}

let salt: Promise<string> | null = null;
/** A random value kept in the database, mixed into every hash here (see the top: accepted to live in the database). */
function saltOf(db: D1) {
  salt ??= (async () => {
    await db.prepare("INSERT OR IGNORE INTO group_listing_meta (k, v) VALUES ('salt', ?)").bind(randomHex(32)).run();
    const r = await db.prepare("SELECT v FROM group_listing_meta WHERE k = 'salt'").first<{ v: string }>();
    if (!r?.v) throw new Error("no salt");
    return r.v;
  })().catch((e) => {
    salt = null;
    throw e;
  });
  return salt;
}

const REASONS = new Set<string>(REPORT_REASONS.map((r) => r.id));
/**
 * POST /api/groups/open/<lid>/report { reason, note, website, openMs }: the same reply whatever happens (a bot or a
 * repeat learns nothing). Dropped: a hidden field only bots fill in, or openMs missing or under 2.5 s. One report per
 * person (ip64) per listing, ever: `who` = SHA-256(ip64 | lid | salt), with no day in it, so one person can't count as
 * several by coming back on other days. LISTING.reviewAt different people in LISTING.reviewDays days take the listing
 * out of the list for the team's review (see the limits below). Only listings in the directory on this site can be
 * reported.
 */
export async function reportOpen(request: Request, lid: string, env: ListingsEnv): Promise<Response> {
  const ok = () => json({ ok: true });
  try {
    if (!LID.test(lid) || !env.STATS_DB) return ok();
    const person = personOf(request);
    if (await limited(env.DIRECTORY_LIMIT, `report:${person}`)) return ok();
    const raw = await readCapped(request, 4000);
    if (raw === null) return ok();
    const b = JSON.parse(raw) as Row;
    if (typeof b.website === "string" && b.website.trim()) return ok();
    const ms = typeof b.openMs === "number" ? b.openMs : NaN;
    if (!Number.isFinite(ms) || ms < 2500) return ok();
    const db = env.STATS_DB;
    await ensureListings(db);
    const now = clock(env);
    const listing = await db.prepare("SELECT lid FROM group_listings WHERE lid = ? AND site = ? AND status = 'listed' AND code IS NOT NULL").bind(lid, siteOf(env)).first();
    if (!listing) return ok();
    const who = await sha256hex(`${person}|${lid}|${await saltOf(db)}`);
    const reason = typeof b.reason === "string" && REASONS.has(b.reason) ? b.reason : "other";
    // one per person per listing (a unique index on lid, who: two at once can't both count)
    const added = await db
      .prepare("INSERT OR IGNORE INTO group_listing_reports (id, lid, received, reason, note, who, status) VALUES (?, ?, ?, ?, ?, ?, 'new')")
      .bind(randomHex(8), lid, iso(now), reason, cleanText(b.note, LISTING.note, true), who)
      .run();
    if (!added.meta?.changes) return ok();
    const n = await db
      .prepare("SELECT COUNT(DISTINCT who) AS n FROM group_listing_reports WHERE lid = ? AND status = 'new' AND received >= ?")
      .bind(lid, iso(now - LISTING.reviewDays * 86_400_000))
      .first<{ n: number }>();
    // Up for review automatically only if the team hasn't already decided on it (mod_at: a restored listing is only
    // flagged now), and at most LISTING.autoReviewsPerDay times a site a day (counted in the same statement, by
    // auto_review = the day); beyond that the reports just show in the hub.
    const day = iso(now).slice(0, 10);
    const AUTO = `status = 'listed' AND mod_at IS NULL AND ? >= ? AND (SELECT COUNT(*) FROM group_listings WHERE site = ? AND auto_review = ?) < ?`;
    const nReports = Number(n?.n ?? 0);
    const auto = [nReports, LISTING.reviewAt, siteOf(env), day, LISTING.autoReviewsPerDay];
    await db
      .prepare(
        `UPDATE group_listings SET reports = (SELECT COUNT(*) FROM group_listing_reports WHERE lid = ? AND status = 'new'), status = CASE WHEN ${AUTO} THEN 'review' ELSE status END, auto_review = CASE WHEN ${AUTO} THEN ? ELSE auto_review END WHERE lid = ?`,
      )
      .bind(lid, ...auto, ...auto, day, lid)
      .run();
    if (Math.random() < 0.1) await pruneListings(db, now).catch(() => {}); // (now and then)
  } catch (e) {
    console.error("listing report failed", lid, (e as Error).message);
  }
  return ok();
}

const MSG_REASONS = new Set<string>(MESSAGE_REPORT_REASONS.map((r) => r.id));
/**
 * POST /api/group/<gid>/chat/report { msg, reason, note, text? } with x-member-key (Dec 22: safety in groups,
 * docs/psychology-for-people-and-ai.md rec. 6). A member reports one chat message to the team, in any group, listed or
 * not. Honest answers (Fable, Dec 22: real reports were being dropped silently): 429 too many (per network, checked
 * first), 403 not in the group (as the chat route says it), 404 the message is gone, 500 not stored, and
 * { ok: true, stored } otherwise (stored false: this member already reported it).
 *
 * The chat is sealed, so the server can't read the message: `text` is its words only when the reader chose to send
 * them (as the reader sent them; nothing here can check them). Stored: the group id, the message id, a SHA-256 of its
 * sealed bytes (proof the message existed, without its words), whether it was a whisper, the reason, the note, the
 * words if given, and `who` = SHA-256(member id | gid:msg | salt): one report per member per message, whatever their
 * network (the about page says so). The member key itself isn't stored. Only a message in the group's log can be
 * reported; a whisper only by the one it was sent to; never one's own. (Dec 29) Or one its sender took back, by a member
 * whose app still had it: `cth` (the SHA-256 of its sealed bytes) must match the tombstone (group-server.ts deleteChat).
 * (Dec 29, Fable follow-up) Or by the record's id alone (`rec: true`, no words, no hash), by a member the record concerns
 * (group-server.ts recordFor: not the sender, a whisper only by its recipient, only someone who joined before it was
 * taken back); their app lists those records when the chat opens (GET chat/gone), so closing the app doesn't end the chance
 * to report. A report of a taken-back message (either way) also keeps its sender's member number, from the record, in
 * group_message_report_senders (pruned with the report), since the record ages out after 90 days; the hub shows the team
 * a short form of it, so repeated reports of one member's taken-back messages can be linked. A report of a message
 * still in the chat doesn't store the sender (the About page lists what a report keeps; the team's action is on the
 * group, and a group's leader removes a member from their own app): while the message is kept, gid + msg leads to it.
 * Every report keeps its own copy (the fingerprint, and the words only if ticked), so a message pushed out of the
 * 300 later doesn't erase a report already filed.
 */
export async function reportMessage(request: Request, gid: string, env: ListingsEnv): Promise<Response> {
  try {
    if (!HEX64.test(gid)) return json({ error: "Not found" }, 404);
    if (!env.STATS_DB || !env.SYNC) return json({ error: "Reporting isn’t set up on this server." }, 503);
    // (Fable, Dec 22) the network's limit first, for everyone
    if (await limited(env.DIRECTORY_LIMIT, `report:${personOf(request)}`)) return json({ error: "Too many reports just now. Please try again in a little while." }, 429);
    // only someone in the group, answered as the chat route answers (a lapsed card: open the group again)
    const notIn = () => json({ error: "Open the group again, then try." }, 403);
    const key = request.headers.get("x-member-key") ?? "";
    if (key.length < 32) return notIn();
    const me = await sha256hex(key);
    // (Dec 23) or someone removed from the group: their card is gone, but they still read the chat, so they can report
    if (!(await env.SYNC.head(`group/${gid}/${me}`)) && !isRemoved((await readRoles(env.SYNC, gid))?.roles, me)) return notIn();
    const raw = await readCapped(request, 6000);
    if (raw === null) return json({ error: "That report is too long." }, 413);
    const b = JSON.parse(raw) as Row;
    const msg = typeof b.msg === "string" && MSG_ID.test(b.msg) ? b.msg : null;
    const gone = () => json({ error: "That message is no longer in the chat, so it can't be reported." }, 404);
    if (!msg) return gone();
    const log = await env.SYNC.get(`groupchat/${gid}`);
    if (!log) return gone();
    const parsed = JSON.parse(new TextDecoder().decode(await log.arrayBuffer())) as { msgs?: { id: string; from: string; to?: string; ct: string }[] };
    const msgs = parsed.msgs ?? [];
    const live = msgs.find((x) => x && x.id === msg);
    // (Dec 29, Fable) taken back by its sender (a shared note): its tombstone, when the reporter's app proves it had the
    // message by sending the SHA-256 of the same sealed bytes
    const cth = typeof b.cth === "string" && HEX64.test(b.cth) ? b.cth : null;
    // (Dec 29, Fable follow-up) or by the record's id alone, by a member it concerns (after reopening the chat)
    const rec = !cth && b.rec === true;
    const roles = rec && !live ? ((await readRoles(env.SYNC, gid))?.roles ?? null) : null;
    const dead =
      live || (!cth && !rec)
        ? undefined
        : (await readTombstones(env.SYNC, gid, clock(env))).list.find((t) => t.id === msg && (cth ? t.h === cth : recordFor(t, me, roles)));
    const m = live ? { from: live.from, to: live.to, h: await sha256hex(String(live.ct)) } : dead ? { from: dead.from, to: dead.to, h: dead.h } : null;
    if (!m) return gone();
    if (m.from === me || (m.to && m.to !== me)) return json({ error: "That message can't be reported from here." }, 403);
    const db = env.STATS_DB;
    await ensureListings(db);
    const reason = typeof b.reason === "string" && MSG_REASONS.has(b.reason) ? b.reason : "other";
    // (a report by the record's id alone carries no words: the reporter's app no longer has the message)
    const text = !rec && typeof b.text === "string" && b.text.trim() ? cleanText(b.text, MESSAGE_TEXT_MAX, true) : null;
    const who = await sha256hex(`${me}|${gid}:${msg}|${await saltOf(db)}`);
    const now = clock(env);
    const id = randomHex(8);
    const add = db
      .prepare("INSERT OR IGNORE INTO group_message_reports (id, gid, msg, ct_hash, whisper, received, reason, note, text, who, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new')")
      .bind(id, gid, msg, m.h, m.to ? 1 : 0, iso(now), reason, cleanText(b.note, LISTING.note, true), text, who);
    // (Dec 29, Fable follow-up) taken back: its sender's member number too, only with a report this request added
    const [res] = dead
      ? await db.batch([
          add,
          db.prepare("INSERT OR IGNORE INTO group_message_report_senders (report, sender) SELECT ?, ? WHERE EXISTS (SELECT 1 FROM group_message_reports WHERE id = ?)").bind(id, dead.from, id),
        ])
      : [await add.run()];
    if (Math.random() < 0.1) await pruneListings(db, now).catch(() => {}); // (now and then)
    return json({ ok: true, stored: !!res.meta?.changes });
  } catch (e) {
    console.error("message report failed", gid.slice(0, 8), (e as Error).message);
    return json({ error: "Couldn't send the report. Try again." }, 500);
  }
}
