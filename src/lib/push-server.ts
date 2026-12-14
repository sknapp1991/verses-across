/**
 * Daily verse notification, the server side (Skylar's OK, Dec 14). One row per subscribed device in D1
 * (STATS_DB, table push_subs, made here the first time it's needed): the push service's address for the device,
 * the hour it asked for and its time zone, and the last local day it was sent. No name, no IP, no account.
 *
 * The Worker's hourly cron (custom-worker.ts → sendDuePushes) knocks once on every device whose local hour has come
 * and that hasn't had today's yet. The knock is an empty Web Push (VAPID-signed, RFC 8292), so there's nothing to
 * encrypt and nothing about the reader in it; the service worker shows the day's verse from /daily-push.json.
 * A device that's gone (404/410 from the push service) is deleted; one that keeps failing (about 2 days of busy errors,
 * or 5 days of refusals) is too. Stored per row: the address, hour, time zone, sign-up date, last day sent, failures.
 */

type Stmt = { bind(...v: unknown[]): Stmt; run(): Promise<unknown>; all<T>(): Promise<{ results: T[] }> };
export type D1 = { prepare(q: string): Stmt; batch(s: Stmt[]): Promise<unknown> };
export type PushEnv = { STATS_DB?: D1; VAPID_PRIVATE_JWK?: string };

import { VAPID_PUBLIC } from "./push";

/** Push services a browser may hand us (Chrome/Android, Firefox, Safari, Edge). Anything else is refused. */
export function allowedEndpoint(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      url.length <= 1000 &&
      /(^|\.)(fcm\.googleapis\.com|android\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(u.hostname)
    );
  } catch {
    return false;
  }
}

export function validTimeZone(tz: string): boolean {
  if (tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

let made = false;
export async function ensureTable(db: D1) {
  if (made) return;
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, hour INTEGER NOT NULL, tz TEXT NOT NULL, last_day TEXT, fails INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL)",
    )
    .run();
  made = true;
}

/* ---------- VAPID (RFC 8292): an ES256 token signed with the site's private key ---------- */

const b64url = (b: ArrayBuffer | Uint8Array) => {
  const a = b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = "";
  for (const c of a) s += String.fromCharCode(c);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const enc = (o: object) => b64url(new TextEncoder().encode(JSON.stringify(o)));

let keyP: Promise<CryptoKey> | null = null;
async function vapidHeader(endpoint: string, jwk: string): Promise<string> {
  keyP ??= Promise.resolve()
    .then(() => crypto.subtle.importKey("jwk", { ...JSON.parse(jwk), ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]))
    .catch((e) => {
      keyP = null; // a bad secret isn't cached for the life of the isolate
      throw e;
    });
  const head = `${enc({ typ: "JWT", alg: "ES256" })}.${enc({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "https://versesacross.com" })}`;
  // WebCrypto's ECDSA signature is already r||s (IEEE P1363), the form a JWT wants
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, await keyP, new TextEncoder().encode(head));
  return `vapid t=${head}.${b64url(sig)}, k=${VAPID_PUBLIC}`;
}

/** One empty push. Returns the push service's status (201 sent; 404/410 gone). */
export async function knock(endpoint: string, jwk: string): Promise<number> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: await vapidHeader(endpoint, jwk), TTL: String(6 * 3600), Urgency: "normal", "Content-Length": "0" },
  });
  return res.status;
}

/* ---------- the hourly send ---------- */

/** The local date ("2026-12-14") and hour in a time zone, now. */
function localNow(tz: string, now: Date, cache: Map<string, Intl.DateTimeFormat>) {
  let f = cache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
    cache.set(tz, f);
  }
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

/** Knocks per hourly run (under the Workers free plan's 50 outgoing requests per run). */
const PER_RUN = 40;

export async function sendDuePushes(env: PushEnv, now = new Date()): Promise<{ due: number; sent: number; gone: number; failed: number }> {
  const db = env.STATS_DB;
  const jwk = env.VAPID_PRIVATE_JWK;
  const tally = { due: 0, sent: 0, gone: 0, failed: 0 };
  if (!db || !jwk) return tally;
  await ensureTable(db);
  const { results } = await db.prepare("SELECT endpoint, hour, tz, last_day FROM push_subs LIMIT 16000").all<{ endpoint: string; hour: number; tz: string; last_day: string | null }>();
  const fmt = new Map<string, Intl.DateTimeFormat>();
  // Due: the chosen hour has come today (local) and today's hasn't gone out. A missed hour (an outage) is made up
  // later the same day; past midnight it's skipped.
  const due = results.flatMap((r) => {
    try {
      const { day, hour } = localNow(r.tz, now, fmt);
      return hour >= r.hour && r.last_day !== day ? [{ ...r, day }] : [];
    } catch {
      return [];
    }
  });
  tally.due = due.length;
  // At most PER_RUN knocks an hour (a Worker run has a cap on outgoing requests); the rest are still due next hour.
  due.splice(PER_RUN);
  // A few at a time (the Worker has a limit on open connections)
  for (let i = 0; i < due.length; i += 6) {
    const batch = due.slice(i, i + 6);
    const done = await Promise.all(batch.map((r) => knock(r.endpoint, jwk).catch(() => 0)));
    const stmts: Stmt[] = [];
    batch.forEach((r, j) => {
      const s = done[j];
      if (s >= 200 && s < 300) {
        tally.sent++;
        stmts.push(db.prepare("UPDATE push_subs SET last_day = ?, fails = 0 WHERE endpoint = ?").bind(r.day, r.endpoint));
      } else if (s === 404 || s === 410 || s === 403) {
        // gone, or no longer ours (403: the key doesn't match the subscription)
        tally.gone++;
        stmts.push(db.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(r.endpoint));
      } else if (s === 0 || s === 429 || s >= 500) {
        // the push service (or the network) is busy: not marked sent, so the next hour tries again; about 2 days of
        // hourly failures and it's dropped
        tally.failed++;
        stmts.push(db.prepare("UPDATE push_subs SET fails = fails + 1 WHERE endpoint = ?").bind(r.endpoint));
        stmts.push(db.prepare("DELETE FROM push_subs WHERE endpoint = ? AND fails >= 48").bind(r.endpoint));
      } else {
        // refused (another 4xx): skipped for today; 5 such days and it's dropped
        tally.failed++;
        stmts.push(db.prepare("UPDATE push_subs SET last_day = ?, fails = fails + 10 WHERE endpoint = ?").bind(r.day, r.endpoint));
        stmts.push(db.prepare("DELETE FROM push_subs WHERE endpoint = ? AND fails >= 48").bind(r.endpoint));
      }
    });
    if (stmts.length) await db.batch(stmts);
  }
  return tally;
}
