/**
 * Moving a study group to a new code (Dec 23, docs/group-member-removal-plan.md step 2: the re-keying). Removing
 * someone in step 1 only stops them posting: they still have the code, so they read on. A move makes a new code C2
 * (a new gid2 and key2) on the leader's device and hands it to every remaining member, one sealed entry each, so the
 * removed person never gets it and the server never sees it.
 *
 * The hand-off (stored by the server at groupmoved/<gid>/<n>, named by the old roles file's `moved.n`; served to each
 * member as their own entry only):
 *   by     the leader's member id (the server sets it: only the leader may move)
 *   lead   { id, pub } sealed with the OLD group key: the leader's whisper key, as on their card
 *   to     { [memberId]: entry }; each entry is { v: 1, from: gid, for: memberId, code: C2, at } sealed with the ECDH
 *          key between the leader's whisper key pair and that member's (the same key whispers use,
 *          src/lib/group-chat.ts). The leader gets one too (ECDH with their own key), for their other devices.
 *
 * A member's app accepts an entry only if: `lead` opens with the old key and names the roles' owner (and `by`); the
 * entry opens with ECDH(my key, the leader's key), which only the leader's device (or mine) can make; it names this
 * group (`from`) and me (`for`); and, when this device has seen the leader's whisper key before, it is the same key
 * (pinned on this device). So a hand-off copied from another group, or another member's entry, is refused; one sealed
 * by anyone but the leader doesn't open.
 *
 * Trust (residual risk, said plainly): the leader's whisper key is believed because it came sealed with the old group
 * key and the server only lets the leader write the hand-off (and the leader's card). Someone who has the old code
 * (the removed person, say) AND controls the server could swap in their own key; the pin above stops that for a member
 * whose device saw the real key before. A device that never saw it has only the server's word, as with whispers today.
 *
 * No server imports, no React, no storage: the app and scripts/test-group-removal.mts share it. The rules the server
 * also needs (moveProblem, the texts, the limits) are in src/lib/group-removal.ts, which imports nothing.
 */
import { fromBase64, hex, normalizeCode, open, seal } from "./secret-code";

const ID = /^[a-f0-9]{64}$/;

/**
 * My secret in the new group, from my old one and the new code: every device of mine works out the same one, so a
 * member who follows the move on two devices is still one member (no second identity to sort out). The server sees the
 * old secret (it's how a member proves who they are) but never C2, so it can't work this out.
 */
export async function moveSecret(oldSecret: string, code2: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`versesacross-group-move-v1|${oldSecret}|${code2}`)));
}

const toB64 = (b: Uint8Array) => {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};

/** The ECDH key between two whisper key pairs (the same on both sides), as the chat makes it. */
export async function pairKey(myPriv: JsonWebKey, theirPub: JsonWebKey): Promise<CryptoKey> {
  const mine = await crypto.subtle.importKey("jwk", myPriv, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]);
  const theirs = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: theirPub.x, y: theirPub.y }, { name: "ECDH", namedCurve: "P-256" }, false, []);
  return crypto.subtle.deriveKey({ name: "ECDH", public: theirs }, mine, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export type Entry = { v: 1; from: string; for: string; code: string; at: number };
type Dh = { pub: JsonWebKey; priv: JsonWebKey };

/**
 * The leader's side: the sealed hand-off for everyone who can get one. `members`: the people moving (removed ids must
 * already be left out; the server refuses them too), each with their whisper key if their card has one. Returns the
 * entries, the sealed `lead`, and who couldn't be handed the code (no whisper key: they need a new invite).
 */
export async function sealHandoff(o: { gid: string; oldKey: CryptoKey; me: string; dh: Dh; code2: string; members: { id: string; pub?: JsonWebKey | null }[]; at?: number }) {
  const at = o.at ?? Date.now();
  const to: Record<string, string> = {};
  const missing: string[] = [];
  const entry = (id: string): Entry => ({ v: 1, from: o.gid, for: id, code: o.code2, at });
  to[o.me] = toB64(await seal(await pairKey(o.dh.priv, o.dh.pub), entry(o.me)));
  for (const m of o.members) {
    if (m.id === o.me || !ID.test(m.id)) continue;
    const pub = m.pub;
    if (!pub || typeof pub.x !== "string" || typeof pub.y !== "string") {
      missing.push(m.id);
      continue;
    }
    try {
      to[m.id] = toB64(await seal(await pairKey(o.dh.priv, pub), entry(m.id)));
    } catch {
      missing.push(m.id); // (a damaged key on their card)
    }
  }
  const lead = toB64(await seal(o.oldKey, { id: o.me, pub: { kty: "EC", crv: "P-256", x: o.dh.pub.x, y: o.dh.pub.y } }));
  return { to, lead, missing, at };
}

/** What the server hands a member: the leader's id, when, the sealed leader key, and this member's own entry. */
export type Handoff = { by: string; at: number; lead: string; entry: string | null };

/**
 * A member's side: the new code, or why not (a plain sentence). `owner`: the old roles' owner. `pinned`: the leader's
 * whisper key as this device last saw it on the leader's card (same owner), if it did.
 */
export async function openHandoff(o: {
  h: Handoff;
  gid: string;
  oldCode: string;
  oldKey: CryptoKey;
  me: string;
  dh: Dh | undefined;
  owner: string;
  pinned?: { id: string; x: string; y: string } | null;
}): Promise<{ code: string; at: number } | { error: string }> {
  const bad = { error: "The hand-off to the new code couldn’t be checked. Ask the group leader for the new invite link." };
  const none = { error: "This device wasn’t handed the new code. Ask the group leader for the new invite link." };
  if (!o.h.entry || !o.dh) return none;
  if (o.h.by !== o.owner) return bad;
  let lead: { id?: unknown; pub?: JsonWebKey };
  try {
    lead = await open<{ id?: unknown; pub?: JsonWebKey }>(o.oldKey, fromBase64(o.h.lead));
  } catch {
    return bad;
  }
  if (lead.id !== o.owner || !lead.pub || typeof lead.pub.x !== "string" || typeof lead.pub.y !== "string") return bad;
  // (this device saw the leader's key before: it must be the same one)
  if (o.pinned && o.pinned.id === o.owner && (o.pinned.x !== lead.pub.x || o.pinned.y !== lead.pub.y)) return bad;
  let e: Entry;
  try {
    e = await open<Entry>(await pairKey(o.dh.priv, lead.pub), fromBase64(o.h.entry));
  } catch {
    return bad; // not sealed by the leader for me
  }
  if (!e || e.v !== 1 || e.from !== o.gid || e.for !== o.me || typeof e.code !== "string" || typeof e.at !== "number") return bad;
  const code = normalizeCode(e.code);
  if (!code || code !== e.code || code === o.oldCode) return bad;
  return { code, at: e.at };
}

/**
 * (Fable, Dec 23) Who the leader's app seals for: only the people in the list the leader confirmed, as the server has
 * them now (someone who left since is out; anyone removed is out). Anyone who joined after the leader confirmed (a
 * removed person back under another name, say) gets no entry: they're in `later`, and need a new invite.
 */
export function splitMoving<M extends { id: string; mine?: boolean }>(now: M[], confirmed: string[], removed: Record<string, number> | undefined) {
  const ok = new Set(confirmed);
  const gone = (id: string) => !!removed && Object.prototype.hasOwnProperty.call(removed, id);
  const others = now.filter((m) => !m.mine && !gone(m.id));
  return { moving: others.filter((m) => ok.has(m.id)), later: others.filter((m) => !ok.has(m.id)) };
}
