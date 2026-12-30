/**
 * Shared study notes (Dec 29): a note sent into a study group's chat as a sealed note card, and taken back.
 * Run: npx tsx scripts/test-group-note-share.mts
 *
 *  - the note card's words: round trip, quotes and line breaks kept, a long note clipped to fit the chat's 1,000
 *    letters, a link only to a /read/ page on this site, a verse card isn't a note card
 *  - who sees "Send to a group": only with a note written, in at least one group, and not in Private mode
 *  - sealed: the card opens with the group's key and not with another group's; the stored log holds no note words
 *  - the server (src/lib/group-server.ts deleteChat on an in-memory bucket): I can take back my own message; someone
 *    else's is refused (403) and stays; a message already gone is fine; bad ids and short keys are refused; a removed
 *    member can still take back their own; the log's etag changes so other apps read it again
 *  - end to end through the app's own code (postToGroup, loadChat, deleteMyLine, sendNoteToGroup, takeBackNote) with
 *    fetch pointed at the real handlers: sent, read by another member, taken back, gone for them too; Private mode
 *    sends nothing
 *  - this device's "Shared to <group>" list: added, only for groups I'm still in, dropped on take-back, records past
 *    90 days and damaged storage ignored, blocked storage keeps working for the visit
 */
const store = new Map<string, string>();
let storageBlocked = false;
const g = globalThis as Record<string, unknown>;
g.localStorage = {
  getItem: (k: string) => {
    if (storageBlocked) throw new Error("blocked");
    return store.has(k) ? store.get(k)! : null;
  },
  setItem: (k: string, v: string) => {
    if (storageBlocked) throw new Error("blocked");
    store.set(k, String(v));
  },
  removeItem: (k: string) => {
    if (storageBlocked) throw new Error("blocked");
    store.delete(k);
  },
  key: () => null,
  length: 0,
  clear: () => store.clear(),
};
const ORIGIN = "https://versesacross.com";
g.window = { location: { origin: ORIGIN }, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => true, matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }) };

const NS = await import("../src/lib/note-share");
const { sha256hex } = await import("../src/lib/sync-server");
type Bucket = import("../src/lib/sync-server").Bucket;
const { postChat, deleteChat, parseLog, listTakenBack } = await import("../src/lib/group-server");
const { deriveKeys, newCode, seal, open, fromBase64 } = await import("../src/lib/secret-code");

let pass = 0;
let fail = 0;
function check(name: string, ok: unknown, detail = "") {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && detail ? `  (${detail})` : ""}`);
}

/* ---- the note card's words ---- */
const href = `${ORIGIN}/read/bible/john/3?v=kjv#v16`;
const n1 = { label: "John 3:16", text: "He said “so loved” — and I keep\nthinking about that.\n\nSecond thought.", href };
const m1 = NS.noteMessage(n1);
const p1 = NS.parseNoteMessage(m1, ORIGIN);
check("a note card reads back: label, words, link", p1?.label === "John 3:16" && p1?.text === n1.text && p1?.href === href, m1);
check("its link opens the passage in the app", p1?.path === "/read/bible/john/3?v=kjv#v16");
check("an old app sees plain words: 📝 Note on <verse>: “…” <link>", m1.startsWith("📝 Note on John 3:16: “He said") && m1.endsWith(`” ${href}`));
check("isNoteMessage knows it", NS.isNoteMessage(m1) && !NS.isNoteMessage("📖 John 3:16 “For God…” x") && !NS.isNoteMessage("hello"));
check("a verse card isn't a note card", NS.parseNoteMessage(`📖 John 3:16 (KJV) “For God so loved” ${href}`, ORIGIN) === null);
check("a link to another site isn't followed", NS.parseNoteMessage(NS.noteMessage({ ...n1, href: "https://evil.example/read/x" }), ORIGIN)?.path === null);
check("a link on this site that isn't a reading page isn't followed", NS.parseNoteMessage(NS.noteMessage({ ...n1, href: `${ORIGIN}/groups` }), ORIGIN)?.path === null);
const long = NS.noteMessage({ label: "Genesis 1:1", text: "word ".repeat(600), href });
check("a long note is clipped to fit the chat (1,000 letters)", long.length <= 1000 && /…” /.test(long), String(long.length));
check("a clipped note still reads back", NS.parseNoteMessage(long, ORIGIN)?.label === "Genesis 1:1");
check("a short note isn't clipped", !m1.includes("…"));
check("the sender is told before Send when a note will be clipped", NS.noteWillClip({ label: "Genesis 1:1", text: "word ".repeat(600), href }) && !NS.noteWillClip(n1));
check("Windows line breaks become plain ones", NS.noteMessage({ ...n1, text: "a\r\nb" }).includes("“a\nb”"));

/* ---- who sees "Send to a group" ---- */
check("not shown without a group", !NS.canShareNote([], false, "my note"));
check("not shown in Private mode", !NS.canShareNote([{}], true, "my note"));
check("not shown without a note", !NS.canShareNote([{}], false, "   "));
check("shown with a note and a group", NS.canShareNote([{}], false, "my note"));

/* ---- sealed with the group's key ---- */
const codeA = newCode();
const kA = await deriveKeys(codeA, "group");
const kB = await deriveKeys(newCode(), "group");
const sealed = await seal(kA.key, { t: m1 });
const back = await open<{ t: string }>(kA.key, sealed);
check("the card opens with the group's key", back.t === m1);
let otherOpened = true;
try {
  await open(kB.key, sealed);
} catch {
  otherOpened = false;
}
check("another group's key can't open it", !otherOpened);

/* ---- the server, on an in-memory bucket ---- */
type Obj = { data: ArrayBuffer; etag: string };
function fakeBucket(): Bucket & { store: Map<string, Obj> } {
  const s = new Map<string, Obj>();
  const meta = (key: string, o: Obj) => ({ key, httpEtag: `"${o.etag}"`, uploaded: new Date(), size: o.data.byteLength });
  return {
    store: s,
    async get(key: string) {
      const o = s.get(key);
      return o ? { ...meta(key, o), arrayBuffer: async () => o.data } : null;
    },
    async head(key: string) {
      const o = s.get(key);
      return o ? meta(key, o) : null;
    },
    async put(key: string, value: ArrayBuffer, opts?: { onlyIf?: { etagMatches?: string } }) {
      const cur = s.get(key);
      if (opts?.onlyIf?.etagMatches && (!cur || cur.etag !== opts.onlyIf.etagMatches)) return null;
      const o = { data: value, etag: crypto.randomUUID().slice(0, 8) };
      s.set(key, o);
      return { httpEtag: `"${o.etag}"` };
    },
    async delete(key: string) {
      s.delete(key);
    },
    async list({ prefix }: { prefix: string }) {
      return { objects: [...s.keys()].filter((k) => k.startsWith(prefix)).map((k) => ({ key: k, uploaded: new Date(), size: 1 })), truncated: false };
    },
  } as unknown as Bucket & { store: Map<string, Obj> };
}
const hexSecret = () => [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
const bucket = fakeBucket();
const gid = kA.id;
const url = `https://example.test/api/group/${gid}/chat`;
const enc = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).buffer as ArrayBuffer;
const ann = { secret: hexSecret() } as { secret: string; id: string };
ann.id = await sha256hex(ann.secret);
const ben = { secret: hexSecret() } as { secret: string; id: string };
ben.id = await sha256hex(ben.secret);
for (const p of [ann, ben]) bucket.store.set(`group/${gid}/${p.id}`, { data: enc({ sealed: true }), etag: "c" });
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const post = async (who: { secret: string }, ct: string) =>
  (await (await postChat(new Request(url, { method: "POST", headers: { "x-member-key": who.secret }, body: JSON.stringify({ ct }) }), gid, bucket)).json()) as { msg: { id: string } };
const del = (who: { secret: string }, id: string) => deleteChat(new Request(`${url}?id=${encodeURIComponent(id)}`, { method: "DELETE", headers: { "x-member-key": who.secret } }), gid, bucket);
const log = async () => (await parseLog({ arrayBuffer: async () => bucket.store.get(`groupchat/${gid}`)!.data })).msgs;

const annNote = (await post(ann, b64(sealed))).msg.id;
const annHello = (await post(ann, b64(await seal(kA.key, { t: "hello" })))).msg.id;
const benLine = (await post(ben, b64(await seal(kA.key, { t: "hi Ann" })))).msg.id;
const stored = new TextDecoder().decode(bucket.store.get(`groupchat/${gid}`)!.data);
check("the stored log holds no note words", !stored.includes("so loved") && !stored.includes("Note on") && !stored.includes("John"));
const etag0 = bucket.store.get(`groupchat/${gid}`)!.etag;
let r = await del(ben, annNote);
check("someone else can't take my note back (403)", r.status === 403);
check("…and it stays", (await log()).some((m) => m.id === annNote));
r = await del(ann, annNote);
check("I can take back my own note", r.status === 200 && !(await log()).some((m) => m.id === annNote));
check("the other messages stay", (await log()).map((m) => m.id).join() === [annHello, benLine].join());
check("the log changes (other apps read it again)", bucket.store.get(`groupchat/${gid}`)!.etag !== etag0);
const raw = JSON.parse(new TextDecoder().decode(bucket.store.get(`groupchat-gone/${gid}`)!.data)) as { gone?: { id: string; from: string; h: string }[] };
check("a content-free tombstone stays (for reports)", raw.gone?.length === 1 && raw.gone[0].id === annNote && raw.gone[0].from === ann.id && raw.gone[0].h === (await sha256hex(b64(sealed))) && !JSON.stringify(raw.gone).includes(b64(sealed)));
r = await del(ann, annNote);
check("taking back one that's gone already is fine", r.status === 200 && ((await r.json()) as { gone?: boolean }).gone === true);
check("a bad id is refused", (await del(ann, "../x")).status === 400);
check("a short key is refused", (await del({ secret: "short" }, annHello)).status === 403);
check("a bad group id is refused", (await deleteChat(new Request(`${url}?id=${annHello}`, { method: "DELETE", headers: { "x-member-key": ann.secret } }), "nope", bucket)).status === 404);
// a removed member can still take back their own (it only removes)
bucket.store.set(`group/${gid}/roles`, { data: enc({ owner: ben.id, mods: {}, joined: { [ben.id]: 1, [ann.id]: 1 }, removed: { [ann.id]: Date.now() }, at: Date.now() }), etag: "r" });
r = await del(ann, annHello);
check("a removed member can still take back their own message", r.status === 200 && !(await log()).some((m) => m.id === annHello));
bucket.store.delete(`group/${gid}/roles`);
check("an empty group chat: nothing to take back, fine", (await deleteChat(new Request(`https://example.test/api/group/${"b".repeat(64)}/chat?id=abcdef12`, { method: "DELETE", headers: { "x-member-key": ann.secret } }), "b".repeat(64), bucket)).status === 200);

/* ---- end to end, through the app's own code ---- */
// fetch goes to the real handlers on the in-memory bucket
g.fetch = async (input: string, init?: RequestInit) => {
  const u = new URL(String(input), ORIGIN);
  const gm = /^\/api\/group\/([a-f0-9]{64})\/chat\/gone$/.exec(u.pathname);
  if (gm) return listTakenBack(new Request(u, init), gm[1], bucket);
  const m = /^\/api\/group\/([a-f0-9]{64})\/chat$/.exec(u.pathname);
  if (!m) return new Response("{}", { status: 404 });
  const req = new Request(u, init);
  const method = (init?.method ?? "GET").toUpperCase();
  if (method === "POST") return postChat(req, m[1], bucket);
  if (method === "DELETE") return deleteChat(req, m[1], bucket);
  // GET: as the route reads the log (the route itself needs Cloudflare)
  const obj = await bucket.get(`groupchat/${m[1]}`);
  return new Response(JSON.stringify({ etag: obj?.httpEtag ?? null, msgs: obj ? (await parseLog(obj)).msgs : [] }), { headers: { "content-type": "application/json" } });
};
const groupsKey = "va-groups:v1";
const annGroup = { code: codeA, name: "Tuesday group", me: "Ann", secret: ann.secret, share: {}, joined: Date.now() };
store.set(groupsKey, JSON.stringify([annGroup]));
const GC = await import("../src/lib/group-chat");
const GS = await import("../src/lib/group-share");
const members = [
  { id: ann.id, name: "Ann", mine: true },
  { id: ben.id, name: "Ben", mine: false },
] as unknown as import("../src/lib/groups").Member[];
const noteId = "note:bible/john/3:16";
let e = await GS.sendNoteToGroup(codeA, noteId, n1);
check("sendNoteToGroup sends", e === null, String(e));
const shared = NS.sharesOf(noteId, [codeA]);
check("…and the note shows Shared to the group", shared.length === 1 && shared[0].code === codeA && shared[0].text === n1.text.trim());
const benView = { ...annGroup, secret: ben.secret, me: "Ben" } as unknown as import("../src/lib/groups").MyGroup;
let seen = await GC.loadChat(benView, members, null);
const line = seen !== "same" ? seen.lines.find((l) => l.id === shared[0].msg) : undefined;
check("another member reads it as a note card", !!line && NS.parseNoteMessage(line.text, ORIGIN)?.text === n1.text && line.from === ann.id);
check("a message starting with / isn't posted", "error" in (await GC.postToGroup(annGroup as never, "/w Ben hi")));
check("an empty message isn't posted", "error" in (await GC.postToGroup(annGroup as never, "   ")));
check("someone not in the group (no card) can't post", "error" in (await GC.postToGroup({ ...annGroup, secret: hexSecret() } as never, "hi")));
e = await GS.takeBackNote(codeA, shared[0].msg);
check("takeBackNote takes it back", e === null, String(e));
check("…the note no longer shows Shared", NS.sharesOf(noteId, [codeA]).length === 0);
seen = await GC.loadChat(benView, members, null);
check("…and it's gone for the other member too", seen !== "same" && !seen.lines.some((l) => l.id === shared[0].msg));
// (Fable) the other member's app can still report it: the hash of the bytes it had matches the tombstone
const { hex } = await import("../src/lib/secret-code");
const { buildMessageReport } = await import("../src/lib/group-safety");
const cth = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(line!.ct!)));
const tomb = (JSON.parse(new TextDecoder().decode(bucket.store.get(`groupchat-gone/${gid}`)!.data)) as { gone?: { id: string; h: string; from: string }[] }).gone?.find((t) => t.id === shared[0].msg);
check("the reader's app kept the sealed bytes, and their hash matches the tombstone (the report's proof)", !!tomb && tomb.h === cth && tomb.from === ann.id);
const rep = buildMessageReport({ msgId: line!.id, reason: "harassment", note: "", includeText: false, text: line!.text, ctHash: cth });
check("the report carries that hash, and no words unless ticked", rep.cth === cth && rep.text === undefined);
// Private mode: nothing leaves the device
const SET = await import("../src/lib/settings");
const setAny = SET as unknown as { updateSettings?: (p: Record<string, unknown>) => void };
setAny.updateSettings?.({ privateMode: true });
const before = (await log()).length;
e = await GS.sendNoteToGroup(codeA, noteId, n1);
check("in Private mode a note isn't sent", /Private mode/.test(String(e)) && (await log()).length === before, String(e));
setAny.updateSettings?.({ privateMode: false });
e = await GS.sendNoteToGroup(codeA, noteId, n1);
const again = NS.sharesOf(noteId, [codeA])[0];
setAny.updateSettings?.({ privateMode: true });
e = await GS.takeBackNote(codeA, again.msg);
check("in Private mode a shared note can still be taken back (it only removes)", e === null && !(await log()).some((m) => m.id === again.msg), String(e));
setAny.updateSettings?.({ privateMode: false });

/* ---- (Dec 29, Fable follow-up) after reopening the chat: the app gets the records, reports by id, dismisses ---- */
{
  const SG = await import("../src/lib/group-safety");
  // Ann shares a note, Ben's chat isn't open, Ann takes it back: Ben opens the chat later
  e = await GS.sendNoteToGroup(codeA, noteId, n1);
  const s1 = NS.sharesOf(noteId, [codeA])[0];
  e = await GS.takeBackNote(codeA, s1.msg);
  check("reopen: the note was shared and taken back", e === null, String(e));
  const recs = await GC.loadTakenBack(benView);
  const rec = recs.find((l) => l.id === s1.msg);
  check("reopen: Ben's app lists it as taken back by Ann, from the server's record, with no words", !!rec && rec.from === ann.id && rec.takenBack === true && rec.record === true && rec.text === "" && !rec.ct);
  check("reopen: Ann's own app doesn't list her own take-backs", !(await GC.loadTakenBack(annGroup as never)).some((l) => l.id === s1.msg));
  const body = SG.buildMessageReport({ msgId: rec!.id, reason: "harassment", note: "", includeText: true, text: "anything", record: true });
  check("reopen: the report goes by id alone (rec), no words, no hash", body.rec === true && !("text" in body) && !("cth" in body));
  const withHash = SG.buildMessageReport({ msgId: "x1234567", reason: "spam", note: "", includeText: false, text: "", ctHash: "a".repeat(64), record: true });
  check("a line whose bytes the app has goes by hash, not rec", withHash.cth === "a".repeat(64) && !("rec" in withHash));
  // Private mode: the list isn't asked for
  setAny.updateSettings?.({ privateMode: true });
  let threw = "";
  await GC.loadTakenBack(benView).catch((x) => (threw = (x as Error).message));
  check("reopen: in Private mode the list isn't fetched", /Private mode/.test(threw), threw);
  setAny.updateSettings?.({ privateMode: false });
  // Dismiss: on this device only, kept with mutes, cleared on leaving
  SG.setMuted(codeA, "m-x", true);
  SG.setDismissed(codeA, s1.msg);
  check("dismissed: kept for this group", SG.readDismissed(codeA).includes(s1.msg) && SG.readDismissed("other").length === 0);
  SG.setHidden(codeA, "h1", true);
  check("dismissed: a mute or hide later doesn't drop it", SG.readDismissed(codeA).includes(s1.msg) && SG.readSafety(codeA).muted.includes("m-x"));
  check("dismissed: readSafety's shape is unchanged", JSON.stringify(Object.keys(SG.readSafety(codeA)).sort()) === JSON.stringify(["hidden", "muted"]));
  SG.clearGroupSafety(codeA);
  check("dismissed: cleared on leaving the group", SG.readDismissed(codeA).length === 0);
}

/* ---- (Fable round 2, 1) the "took back a message" line, worked out by the app ---- */
{
  const T = Date.now();
  const L = (id: string, at: number, mine = false) => ({ id, from: mine ? ann.id : ben.id, at, text: "x", mine }) as import("../src/lib/group-chat").ChatLine;
  const only = [L("n1", T - 1000)];
  const R = (ls: { id: string; at: number }[]) => ls.map((l) => ({ id: l.id, at: l.at }));
  let tb = GC.takenBackSince(only, [], T);
  check("the only message (a note), taken back: the line shows", tb.length === 1 && tb[0].id === "n1" && tb[0].takenBack === true);
  tb = GC.takenBackSince([L("a", T - 3000), L("b", T - 2000)], R([L("b", T - 2000)]), T);
  check("the oldest message, taken back: the line shows", tb.map((l) => l.id).join() === "a");
  const full = Array.from({ length: 300 }, (_, i) => L(`k${i}`, T - 300 + i));
  tb = GC.takenBackSince([L("old", T - 5000), ...full.slice(0, 299)], R(full), T);
  check("a full log (300) whose oldest went: a trim, not a take-back", tb.length === 0);
  tb = GC.takenBackSince([...full, L("new", T - 1)], R(full), T);
  check("a full log, a newer message gone: still a take-back", tb.map((l) => l.id).join() === "new");
  tb = GC.takenBackSince([L("aged", T - 91 * 86_400_000), L("me", T - 10, true)], [], T);
  check("aged past 90 days, or my own: not shown as taken back", tb.length === 0);
  // (round 3) a whisper that can't be opened any more is still on the server's list: not a take-back
  tb = GC.takenBackSince([L("w", T - 50)], [{ id: "w", at: T - 50 }], T);
  check("a line no longer readable here but still on the server: not shown as taken back", tb.length === 0);
}

/* ---- (Fable round 2, 3) take-backs: a cap per sender a day, and no record pushed out by others ---- */
{
  const b2 = fakeBucket();
  const gid2 = "c".repeat(64);
  const u2 = `https://example.test/api/group/${gid2}/chat`;
  const P = async () => {
    const secret = hexSecret();
    const id = await sha256hex(secret);
    b2.store.set(`group/${gid2}/${id}`, { data: enc({ sealed: true }), etag: "c" });
    return { secret, id };
  };
  const [abuser, other] = [await P(), await P()];
  const say = async (who: { secret: string }) =>
    ((await (await postChat(new Request(u2, { method: "POST", headers: { "x-member-key": who.secret }, body: JSON.stringify({ ct: btoa("y".repeat(40)) }) }), gid2, b2)).json()) as { msg: { id: string } }).msg.id;
  const back = (who: { secret: string }, id: string, at: number) => deleteChat(new Request(`${u2}?id=${id}`, { method: "DELETE", headers: { "x-member-key": who.secret } }), gid2, b2, at);
  const gone = async () => (JSON.parse(new TextDecoder().decode(b2.store.get(`groupchat-gone/${gid2}`)!.data)) as { gone?: { id: string; from: string }[] }).gone ?? [];
  const T0 = Date.now();
  const abusive = await say(abuser);
  check("the abusive note is taken back", (await back(abuser, abusive, T0)).status === 200);
  let codes: number[] = [];
  for (let i = 0; i < 20; i++) codes.push((await back(abuser, await say(abuser), T0 + 1000 + i)).status);
  check("19 more take-backs that day are fine, the 21st is refused (429)", codes.slice(0, 19).every((c) => c === 200) && codes[19] === 429, codes.join());
  check("…and the refused message stays in the chat", (await gone()).filter((t) => t.from === abuser.id).length === 20);
  check("the next day, take-backs work again", (await back(abuser, await say(abuser), T0 + 86_400_000 + 5000)).status === 200);
  // someone else taking back many (over many days) never pushes out the abusive note's record
  codes = [];
  for (let d = 0; d < 20; d++) for (let i = 0; i < 20; i++) codes.push((await back(other, await say(other), T0 + 2 * 86_400_000 + d * 86_400_000 + i)).status);
  check("400 take-backs by another member (20 a day)", codes.every((c) => c === 200), String(codes.filter((c) => c !== 200).length));
  check("the abusive note's record is still kept", (await gone()).some((t) => t.id === abusive));
  check("…and it is dropped only after 90 days (at the next write)", await (async () => {
    await back(other, await say(other), T0 + 91 * 86_400_000);
    return !(await gone()).some((t) => t.id === abusive);
  })());
}

/* ---- (Fable round 3) take-back records: their own object, a cap per group, per network too ---- */
{
  const b3 = fakeBucket();
  const gid3 = "d".repeat(64);
  const u3 = `https://example.test/api/group/${gid3}/chat`;
  const P = async () => {
    const secret = hexSecret();
    const id = await sha256hex(secret);
    b3.store.set(`group/${gid3}/${id}`, { data: enc({ sealed: true }), etag: "c" });
    return { secret, id };
  };
  const say = async (who: { secret: string }) =>
    ((await (await postChat(new Request(u3, { method: "POST", headers: { "x-member-key": who.secret }, body: JSON.stringify({ ct: btoa("q".repeat(40)) }) }), gid3, b3)).json()) as { msg: { id: string } }).msg.id;
  const back = (who: { secret: string }, id: string, at = Date.now()) => deleteChat(new Request(`${u3}?id=${id}`, { method: "DELETE", headers: { "x-member-key": who.secret } }), gid3, b3, at);
  const chatSize = () => b3.store.get(`groupchat/${gid3}`)!.data.byteLength;
  const keep = await P();
  const kept = await say(keep);
  const size0 = chatSize();
  // a fresh member id each time (ids are free): the per-sender cap doesn't stop this; the per-group one does
  const codes: number[] = [];
  let first = "";
  for (let i = 0; i < 2001; i++) {
    const p = await P();
    const id = await say(p);
    if (!first) first = id;
    codes.push((await back(p, id)).status);
  }
  check("rotating member ids: 2,000 take-backs kept, the 2,001st refused (429)", codes.slice(0, 2000).every((c) => c === 200) && codes[2000] === 429, String(codes.filter((c) => c !== 200).length));
  const recs = (JSON.parse(new TextDecoder().decode(b3.store.get(`groupchat-gone/${gid3}`)!.data)) as { gone: unknown[] }).gone;
  check("…exactly 2,000 records, none evicted (the first is still there)", recs.length === 2000 && JSON.stringify(recs).includes(first));
  check("the chat object carries no records: its size is unchanged by take-backs (only the one refused message is in it)", !new TextDecoder().decode(b3.store.get(`groupchat/${gid3}`)!.data).includes("gone") && chatSize() <= size0 + 200, `${size0} -> ${chatSize()}`);
  check("the message refused a take-back stays readable in the chat", (JSON.parse(new TextDecoder().decode(b3.store.get(`groupchat/${gid3}`)!.data)) as { msgs: { id: string }[] }).msgs.some((m) => m.id === kept));
  check("after 90 days, take-backs work again (old records pruned)", (await back(keep, kept, Date.now() + 91 * 86_400_000)).status === 200);
  // per network: the route's helper, on the directory's limiter
  const { takeBackLimited } = await import("../src/lib/group-listings-server");
  const seen: string[] = [];
  const lim = { limit: async ({ key }: { key: string }) => (seen.push(key), { success: seen.filter((k) => k === key).length <= 20 }) };
  const rq = () => new Request(u3, { method: "DELETE", headers: { "cf-connecting-ip": "198.51.100.200" } });
  const res: boolean[] = [];
  for (let i = 0; i < 21; i++) res.push(await takeBackLimited(rq(), { DIRECTORY_LIMIT: lim }));
  check("per network: 20 take-backs pass, the 21st is limited", res.slice(0, 20).every((x) => !x) && res[20] === true);
  check("…counted under its own key (not the directory's), one per network", seen[0].startsWith("takeback:") && new Set(seen).size === 1);
  await takeBackLimited(new Request(u3, { method: "DELETE", headers: { "cf-connecting-ip": "203.0.113.9" } }), { DIRECTORY_LIMIT: lim });
  check("…another network has its own count", new Set(seen).size === 2 && seen[seen.length - 1].startsWith("takeback:"));
  const routeSrc = (await import("node:fs")).readFileSync(new URL("../src/app/api/group/[gid]/chat/route.ts", import.meta.url), "utf8");
  check("the DELETE route checks it before deleting", /takeBackLimited\(request, listingsEnv\(\)\)[\s\S]*return deleteChat/.test(routeSrc));
}

/* ---- (Fable round 4) two first-ever take-backs in a group at once: both records kept ---- */
{
  let both = 0;
  for (let run = 0; run < 20; run++) {
    const b4 = fakeBucket();
    const gid4 = (run.toString(16).padStart(2, "0") + "e".repeat(62)).slice(0, 64);
    // force the race: the first "is it there?" check on the records waits until both take-backs have asked it
    const head0 = b4.head.bind(b4);
    let waiting: (() => void)[] = [];
    let raced = false;
    b4.head = async (key: string) => {
      if (!raced && key === `groupchat-gone/${gid4}`) {
        const r = await head0(key);
        await new Promise<void>((go) => {
          waiting.push(go);
          if (waiting.length === 2) {
            raced = true;
            waiting.forEach((f) => f());
            waiting = [];
          } else setTimeout(() => go(), 200);
        });
        return r;
      }
      return head0(key);
    };
    const u4 = `https://example.test/api/group/${gid4}/chat`;
    const P = async () => {
      const secret = hexSecret();
      const id = await sha256hex(secret);
      b4.store.set(`group/${gid4}/${id}`, { data: enc({ sealed: true }), etag: "c" });
      return { secret, id };
    };
    const say = async (who: { secret: string }) =>
      ((await (await postChat(new Request(u4, { method: "POST", headers: { "x-member-key": who.secret }, body: JSON.stringify({ ct: btoa("r".repeat(40)) }) }), gid4, b4)).json()) as { msg: { id: string } }).msg.id;
    const [a1, a2] = [await P(), await P()];
    const [m1, m2] = [await say(a1), await say(a2)];
    const rs = await Promise.all([
      deleteChat(new Request(`${u4}?id=${m1}`, { method: "DELETE", headers: { "x-member-key": a1.secret } }), gid4, b4),
      deleteChat(new Request(`${u4}?id=${m2}`, { method: "DELETE", headers: { "x-member-key": a2.secret } }), gid4, b4),
    ]);
    const recs = (JSON.parse(new TextDecoder().decode(b4.store.get(`groupchat-gone/${gid4}`)!.data)) as { gone: { id: string }[] }).gone.map((t) => t.id);
    const msgs = (JSON.parse(new TextDecoder().decode(b4.store.get(`groupchat/${gid4}`)!.data)) as { msgs: unknown[] }).msgs;
    if (rs.every((r) => r.status === 200) && recs.includes(m1) && recs.includes(m2) && recs.length === 2 && msgs.length === 0) both++;
  }
  check("two first take-backs at once (20 runs, the race forced): both records kept every time, both messages gone", both === 20, `${both}/20`);
}

/* ---- (Fable round 2, 4) the About page says exactly when a taken-back note can be reported ---- */
{
  const { readFileSync } = await import("node:fs");
  const about = readFileSync(new URL("../src/app/about/page.tsx", import.meta.url), "utf8").replace(/\s+/g, " ").replace(/&rsquo;/g, "’");
  check(
    "About: reportable after reopening, by whoever could see it, with the list and the sender's number said",
    about.includes("That lets anyone who was in the group when it was taken back (someone removed from the group too; for a whisper, only the person it was sent to) still report it, even after closing the app: when they open the chat, it shows the newest 50 of these records that concern them (who took it back and when it was sent, never its words) until they dismiss them, and a report of a taken-back message also keeps the sender’s anonymous member number;") &&
      !about.includes("while the chat that showed it is open"),
  );
  check("About: what the record holds, and no words", about.includes("when it was sent and taken back, the sender’s anonymous member number, a whisper’s recipient, and a fingerprint of it") && about.includes("a record of it without its words for 90 days"));
  check("About: ignored after 90 days, removed at the group's next write", about.includes("after 90 days the record is ignored, and it is removed the next time anyone in the group takes a message back"));
  check("About: the record lists the message's id, and take-backs can be refused", about.includes("the message’s id, when it was sent and taken back") && about.includes("taking back is limited to 20 messages a day per person and 20 a minute per network, and can be refused for up to 90 days if a group has had very many messages taken back"));
  check("About: Private mode names the two requests that still go", about.includes("except two requests that only remove something: leaving a study group, and taking back a note you shared to one"));
  const chatSrc = readFileSync(new URL("../src/components/group-chat.tsx", import.meta.url), "utf8") + readFileSync(new URL("../src/lib/group-chat.ts", import.meta.url), "utf8");
  check("the chat keeps no copy of lines on the device (only dismissed ids, in group-safety.ts)", !/localStorage|indexedDB/.test(chatSrc));
  check("the chat's help line says the same", chatSrc.includes("Anyone who could see it can still report it for 90 days"));
}

/* ---- this device's Shared list ---- */
store.delete("va-note-shares:v1");
NS.resetNoteSharesForTest();
NS.addShare("note:a", { code: "G1", msg: "m1", at: Date.now() - 1000, text: "x" });
NS.addShare("note:a", { code: "G2", msg: "m2", at: Date.now(), text: "x" });
check("two groups, newest first", NS.sharesOf("note:a").map((s) => s.msg).join() === "m2,m1");
check("only groups I'm still in", NS.sharesOf("note:a", ["G1"]).map((s) => s.msg).join() === "m1");
NS.dropShare("m2");
check("dropped on take-back", NS.sharesOf("note:a").map((s) => s.msg).join() === "m1");
NS.resetNoteSharesForTest();
check("kept in storage", NS.sharesOf("note:a").length === 1);
store.set("va-note-shares:v1", JSON.stringify({ "note:old": [{ code: "G", msg: "o", at: Date.now() - 91 * 86_400_000, text: "x" }], "note:bad": [{ code: 1 }], "note:ok": [{ code: "G", msg: "k", at: Date.now(), text: "y" }] }));
NS.resetNoteSharesForTest();
check("records past 90 days and damaged ones are ignored", NS.sharesOf("note:old").length === 0 && NS.sharesOf("note:bad").length === 0 && NS.sharesOf("note:ok").length === 1);
store.set("va-note-shares:v1", "{not json");
NS.resetNoteSharesForTest();
check("damaged storage counts as empty", NS.sharesOf("note:ok").length === 0);
storageBlocked = true;
NS.resetNoteSharesForTest();
let threw = false;
try {
  NS.addShare("note:b", { code: "G", msg: "b1", at: Date.now(), text: "z" });
} catch {
  threw = true;
}
check("blocked storage: no crash, kept for this visit", !threw && NS.sharesOf("note:b").length === 1);
storageBlocked = false;

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0); // (module timers from the app code must not keep the run open)
