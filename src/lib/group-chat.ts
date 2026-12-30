"use client";
/**
 * Study-group chat (hub a3b33a99). Messages are sealed on the device with the group's key (everyone with the group
 * code can read them; the server cannot). A whisper ("/w name message") is sealed with a key only the sender and
 * the recipient can make: ECDH between this device's key pair for the group (MyGroup.dh, made the first time the
 * chat opens; its public half goes on my card) and theirs. Others in the group see nothing of it.
 * "Don't accept whispers" (Dec 22, safety in groups): my card carries `nw`, so others' apps refuse to whisper me, and
 * whispers that reach me anyway (an old app, or someone ignoring it) aren't shown here.
 * See src/app/api/group/[gid]/chat/route.ts.
 */
import { getGroups, groupKeysAlways, keysFor, memberId, updateMyGroup, type Member, type MyGroup } from "./groups";
import { fromBase64, open, seal } from "./secret-code";
import { CHAT_KEEP, CHAT_MAX_AGE, MESSAGE_TEXT_MAX } from "./open-groups";

const toB64 = (b: Uint8Array) => {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};

export type ChatLine = {
  id: string;
  from: string; // member id
  at: number;
  text: string;
  /** A whisper: the other person's member id (to them, or from them). */
  whisper?: { to: string };
  /** Sent by me and stored on the server (✓). */
  mine: boolean;
  /** (Dec 29) its sealed bytes as stored: a report of a message its sender later took back proves it with their hash. */
  ct?: string;
  /** (Dec 29) gone from the server while this chat was open: its sender took it back (shown as a line, still reportable). */
  takenBack?: boolean;
  /** (Dec 29, follow-up) known only from the server's take-back record (GET chat/gone): no words or sealed bytes here. */
  record?: boolean;
};
type Raw = { id: string; from: string; to?: string; at: number; ct: string };
/** A message as the server listed it (id and time only). */
export type RawRef = { id: string; at: number };

/** The longest message (open-groups.ts; note-share.ts noteMessage fits a note in it). */
const MAX = MESSAGE_TEXT_MAX;

const making = new Map<string, Promise<MyGroup | null>>();
/** This device's whisper key pair for the group (made once, kept with the group). Null if the group was left. */
export function ensureWhisperKeys(code: string): Promise<MyGroup | null> {
  let p = making.get(code);
  if (!p) {
    p = (async () => {
      const g = getGroups().find((x) => x.code === code);
      if (!g || g.dh) return g ?? null;
      const pair = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"])) as CryptoKeyPair;
      const dh = { pub: await crypto.subtle.exportKey("jwk", pair.publicKey), priv: await crypto.subtle.exportKey("jwk", pair.privateKey) };
      // (another tab may have made them meanwhile: keep the first)
      if (getGroups().find((x) => x.code === code)?.dh) return getGroups().find((x) => x.code === code)!;
      updateMyGroup(code, { dh });
      return getGroups().find((x) => x.code === code) ?? null;
    })();
    making.set(code, p);
  }
  return p;
}

const pairKeys = new Map<string, Promise<CryptoKey>>();
/** The key for whispers between me and one other member (the same on both devices). */
function whisperKey(g: MyGroup, theirPub: JsonWebKey): Promise<CryptoKey> {
  const id = `${g.code}|${g.dh!.pub.x}|${theirPub.x}|${theirPub.y}`;
  let p = pairKeys.get(id);
  if (!p) {
    p = (async () => {
      const mine = await crypto.subtle.importKey("jwk", g.dh!.priv, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]);
      const theirs = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: theirPub.x, y: theirPub.y }, { name: "ECDH", namedCurve: "P-256" }, false, []);
      return crypto.subtle.deriveKey({ name: "ECDH", public: theirs }, mine, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    })();
    pairKeys.set(id, p);
  }
  return p;
}

/** The chat since `etag` (null = changed, with every line I can read), or "same". */
export async function loadChat(g: MyGroup, members: Member[], etag: string | null): Promise<{ etag: string | null; lines: ChatLine[]; stale: boolean; raw: RawRef[] } | "same"> {
  const k = await keysFor(g.code);
  const res = await fetch(`/api/group/${k.id}/chat${etag ? `?etag=${encodeURIComponent(etag)}` : ""}`, { cache: "no-store" });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Couldn’t load the chat.");
  const data = (await res.json()) as { same?: true; etag: string | null; msgs: Raw[] };
  if (data.same) return "same";
  const me = await memberId(g.secret);
  const byId = new Map(members.map((m) => [m.id, m]));
  const lines: ChatLine[] = [];
  // someone we don't know yet (joined after the list was loaded) or a whisper we can't open for lack of a key
  let stale = false;
  for (const m of data.msgs) {
    if (!byId.has(m.from)) stale = true;
    try {
      if (m.to) {
        // a whisper: only between the two of them
        if (m.from !== me && m.to !== me) continue;
        // (Dec 22) "Don't accept whispers" here: whispers from others aren't shown (mine still are)
        if (g.noWhispers && m.from !== me) continue;
        const other = byId.get(m.from === me ? m.to : m.from);
        if (!g.dh || !other?.pub) {
          stale = true;
          continue;
        }
        const v = await open<{ t: string }>(await whisperKey(g, other.pub), fromBase64(m.ct));
        lines.push({ id: m.id, from: m.from, at: m.at, text: v.t, whisper: { to: m.to }, mine: m.from === me, ct: m.ct });
      } else {
        const v = await open<{ t: string }>(k.key, fromBase64(m.ct));
        lines.push({ id: m.id, from: m.from, at: m.at, text: v.t, mine: m.from === me, ct: m.ct });
      }
    } catch {
      /* not readable here (an old key, or someone who left): skip */
    }
  }
  // raw: every message the server sent, readable here or not (see takenBackSince)
  return { etag: data.etag, lines, stale, raw: data.msgs.map((m) => ({ id: m.id, at: m.at })) };
}

/**
 * Send a line. "/w name message" (or /whisper) whispers to the member of that name. Returns an error to show, or
 * null when it was stored.
 */
export async function sendChat(g: MyGroup, members: Member[], input: string): Promise<string | null> {
  let text = input.trim();
  if (!text) return null;
  let to: Member | undefined;
  // "/r" is turned into "/w name" in the chat box; one that reaches here has no one to reply to. Never post it (or
  // any other /command) to the whole group: it may be a private message.
  if (/^\/r(\s|$)/i.test(text)) return "No one to reply to yet: /w name message";
  if (/^\/(?!w\b|whisper\b)\S/i.test(text)) return "To whisper: /w name your message. (Other / commands aren’t sent.)";
  const w = /^\/(?:w|whisper)\s+([\s\S]+)$/i.exec(text);
  if (/^\/(?:w|whisper)\b/i.test(text)) {
    if (!w) return "To whisper: /w name your message";
    const rest = w[1];
    const low = rest.toLowerCase();
    const others = members.filter((m) => !m.mine);
    // the longest full name the line starts with ("/w Sam Lee hi"), else the first word of a name ("/w Sam hi")
    const full = others
      .filter((m) => low.startsWith(m.name.toLowerCase()) && /^\s/.test(rest.slice(m.name.length)))
      .sort((a, b) => b.name.length - a.name.length);
    const first = rest.split(/\s+/)[0].toLowerCase();
    const hits = full.length ? full.filter((m) => m.name.length === full[0].name.length) : others.filter((m) => m.name.toLowerCase().split(/\s+/)[0] === first);
    const said = full.length ? full[0].name : rest.split(/\s+/)[0];
    if (!hits.length) return `No one called “${said}” in this group.`;
    if (hits.length > 1) return `More than one “${said}”: use their full name.`;
    to = hits[0];
    // (Dec 22) they turned off whispers in this group (their card says so): an honest app doesn't send one
    if (to.nw) return `${to.name} isn’t taking whispers in this group.`;
    if (!to.pub) return `${to.name} hasn’t opened the chat yet, so a whisper can’t reach them. (If they just did, wait a moment and try again.)`;
    text = rest.slice(full.length ? full[0].name.length : said.length).trim();
    if (!text) return "To whisper: /w name your message";
  }
  if (text.length > MAX) return `That’s too long (${MAX} letters at most).`;
  const k = await keysFor(g.code);
  const key = to ? await whisperKey(g, to.pub!) : k.key;
  const res = await fetch(`/api/group/${k.id}/chat`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-member-key": g.secret },
    body: JSON.stringify({ ct: toB64(await seal(key, { t: text })), ...(to ? { to: to.id } : {}) }),
  });
  if (!res.ok) return (await res.json().catch(() => null))?.error ?? "Couldn’t send.";
  return null;
}

/**
 * (Dec 29, shared study notes) Post one line to the whole group (never a whisper), sealed with the group's key like any
 * other message, and get back the id the server gave it, so the sender can take it back later (src/lib/group-share.ts
 * sendNoteToGroup). Lines starting with "/" are refused here too.
 */
export async function postToGroup(g: MyGroup, text: string): Promise<{ id: string } | { error: string }> {
  const t = text.trim();
  if (!t) return { error: "Nothing to send." };
  if (t.startsWith("/")) return { error: "That can’t be sent." };
  if (t.length > MAX) return { error: `That’s too long (${MAX} letters at most).` };
  const k = await keysFor(g.code);
  const res = await fetch(`/api/group/${k.id}/chat`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-member-key": g.secret },
    body: JSON.stringify({ ct: toB64(await seal(k.key, { t })) }),
  });
  const data = (await res.json().catch(() => null)) as { msg?: { id?: string }; error?: string } | null;
  if (!res.ok || !data?.msg?.id) return { error: data?.error ?? "Couldn’t send." };
  return { id: data.msg.id };
}

/** (Dec 29) Take back one of my own lines (a shared note). Null when it's gone from the chat; else an error to show. */
export async function deleteMyLine(g: Pick<MyGroup, "code" | "secret">, id: string): Promise<string | null> {
  // (Fable, Dec 29) works in Private mode too, as leaving a group does: it only removes, and carries nothing about the reader
  const k = await groupKeysAlways(g.code);
  const res = await fetch(`/api/group/${k.id}/chat?id=${encodeURIComponent(id)}`, { method: "DELETE", headers: { "x-member-key": g.secret } });
  if (!res.ok) return (await res.json().catch(() => null))?.error ?? "Couldn’t take it back.";
  return null;
}

/**
 * (Dec 29, Fable follow-up) The messages taken back in the last 90 days that concern me (the server's records: no words),
 * as "took back a message" lines, so I can still report one after the chat was closed and reopened. Asked once when the
 * chat opens (not on every check). Like every group request, paused in Private mode (keysFor throws). Whispers to me are
 * left out when I don't accept whispers in this group, as they are in the chat.
 */
export async function loadTakenBack(g: MyGroup): Promise<ChatLine[]> {
  const k = await keysFor(g.code);
  const res = await fetch(`/api/group/${k.id}/chat/gone`, { cache: "no-store", headers: { "x-member-key": g.secret } });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Couldn’t load the chat.");
  const data = (await res.json().catch(() => null)) as { gone?: unknown } | null;
  const me = await memberId(g.secret);
  const out: ChatLine[] = [];
  for (const r of Array.isArray(data?.gone) ? (data.gone as Record<string, unknown>[]) : []) {
    if (!r || typeof r.id !== "string" || typeof r.from !== "string" || typeof r.sentAt !== "number" || r.from === me) continue;
    if (r.whisper === true && g.noWhispers) continue;
    out.push({ id: r.id, from: r.from, at: r.sentAt, text: "", mine: false, takenBack: true, record: true, ...(r.whisper === true ? { whisper: { to: me } } : {}) });
  }
  return out;
}

/**
 * (Dec 29, Fable) Others' lines shown last time that are gone now because their sender took them back (shown as "took
 * back a message · Report…" for the rest of the visit). Judged by the server's own list (`raw`, readable here or not), so
 * a whisper that can't be opened any more isn't counted. Not a take-back: my own lines, lines past 90 days, and, only
 * when the log was full (CHAT_KEEP, so the server may have trimmed its oldest), lines no newer than the oldest left.
 */
export function takenBackSince(prev: readonly ChatLine[], raw: readonly RawRef[], now = Date.now()): ChatLine[] {
  const ids = new Set(raw.map((m) => m.id));
  const oldest = raw.length ? Math.min(...raw.map((m) => m.at)) : Infinity;
  return prev
    .filter((l) => !l.mine && !l.takenBack && !ids.has(l.id) && l.at >= now - CHAT_MAX_AGE && !(raw.length >= CHAT_KEEP && l.at <= oldest))
    .map((l) => ({ ...l, takenBack: true }));
}
