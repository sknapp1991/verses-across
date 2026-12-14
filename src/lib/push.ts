/**
 * Daily verse notification, the browser side (Skylar's OK, Dec 14: "Yes for the daily verse notifications", with an
 * easy way out). Off until the reader turns it on in Settings (daily-push-control.tsx). Turning it on asks the
 * browser's permission, subscribes this device to Web Push and sends the server only what it needs to knock once a
 * day: the push service's address for this device, the hour and the time zone (src/app/api/push). The push carries
 * no text; the service worker shows the day's verse from /daily-push.json. Off (Settings, the notification's own
 * "Turn off" button, or Private mode) deletes the server's row and unsubscribes.
 *
 * Old browsers (Safari before 16; iPhones before 16.4 or outside the home-screen app) have no Web Push: the switch
 * says so instead of showing.
 */
import { SITE_SIDE } from "./site";

/** The site's public VAPID key (its private half is the Worker secret VAPID_PRIVATE_JWK). Public by design. */
export const VAPID_PUBLIC = "BMQi0u3BmRnhT0LlKDr1XD_kHhODw_ch3NhhyNMuXfrhzNM4zAO-yXmdTbZYDHiwgNyunFsfe6HezGUmRWD6CWU";

/** The reader's chosen hour, kept on this device so the switch shows it (the server keeps its own copy). */
const HOUR_KEY = "va-push-hour:v1";
export const DEFAULT_HOUR = 8;

export type PushSupport = "yes" | "no" | "ios-home"; // ios-home: an iPhone/iPad in Safari: works once added to the home screen

export function pushSupport(): PushSupport {
  if (typeof window === "undefined" || SITE_SIDE === "library") return "no";
  const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (ok) return "yes";
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !standalone ? "ios-home" : "no";
}

export function savedHour(): number {
  try {
    const h = Number(localStorage.getItem(HOUR_KEY));
    return localStorage.getItem(HOUR_KEY) !== null && Number.isInteger(h) && h >= 0 && h <= 23 ? h : DEFAULT_HOUR;
  } catch {
    return DEFAULT_HOUR;
  }
}

function b64urlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4));
  const out = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  // The worker is registered on load (offline.tsx); wait for it, but not forever (dev builds never register it).
  return Promise.race([navigator.serviceWorker.ready, new Promise<null>((r) => setTimeout(() => r(null), 8000))]);
}

/** Is this device subscribed right now (and allowed to show notifications)? */
export async function pushIsOn(): Promise<boolean> {
  if (pushSupport() !== "yes" || Notification.permission !== "granted") return false;
  const reg = await registration();
  return !!(reg && (await reg.pushManager.getSubscription()));
}

const timeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

async function send(method: "POST" | "DELETE", body: object) {
  const res = await fetch("/api/push", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(res.status === 429 ? "Too many tries, wait a minute" : `Couldn’t reach the server (${res.status})`);
}

/**
 * Turn on (or change the hour). Asks permission the first time. Returns "denied" when the reader (or the browser)
 * said no, so the switch can explain where to allow it.
 */
export async function enableDailyPush(hour: number): Promise<"on" | "denied"> {
  if (pushSupport() !== "yes") throw new Error("This browser can’t show notifications");
  const perm = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  if (perm !== "granted") return "denied";
  const reg = await registration();
  if (!reg) throw new Error("The app isn’t ready yet, try again in a moment");
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToBytes(VAPID_PUBLIC) }));
  await send("POST", { endpoint: sub.endpoint, hour, tz: timeZone() });
  try {
    localStorage.setItem(HOUR_KEY, String(hour));
  } catch {
    /* private browsing: the server still has it */
  }
  return "on";
}

/** Turn off: the server forgets this device, then the browser drops the subscription. */
export async function disableDailyPush(): Promise<void> {
  const reg = pushSupport() === "yes" ? await registration() : null;
  const sub = reg ? await reg.pushManager.getSubscription() : null;
  if (!sub) return;
  await send("DELETE", { endpoint: sub.endpoint }).catch(() => {}); // the server also drops it at the next send (410)
  await sub.unsubscribe().catch(() => {});
}
