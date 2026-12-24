/*
 * Verses Across service worker: read offline.
 * - Scripture and search files (/texts, /search), reference entries (/ref/*.json), app code (/_next/static) and icons: served from the
 *   cache when there, refreshed in the background (stale-while-revalidate).
 * - Pages: network first; when offline, the last copy of that page (so chapters you've opened, and the
 *   app itself, keep working without a connection).
 * - Offline downloads (src/lib/downloads.ts) are saved by the page into two caches of their own, which
 *   survive VERSION bumps: va-saved (scripture files) and va-audio (recorded chapters + timings).
 *   Scripture files are served from va-saved first; recordings are served from va-audio when saved,
 *   with Range support so players can seek and iPhones can play.
 * - The recordings list (/api/audio/index.json) and download sizes (/offline/index.json) are kept too, so
 *   saved audio is still found offline. Requests with ?va-dl=1 (downloads in progress) skip every cache.
 * - Never cached here: /api (AI, audio streaming) unless saved as a download, anything from other sites.
 * Bump VERSION to drop old caches.
 * - Search index files (/search) live in a cache of their own, named by SEARCH_VERSION. Bump SEARCH_VERSION whenever
 *   the index format or the word rules change (src/lib/search-text.ts): returning visitors then drop their old shards
 *   at once instead of matching new code against old words. Bumping it leaves page copies, scripture files and
 *   downloads alone (bumping VERSION would also wipe the saved chapter pages that offline reading falls back on).
 *   s2 (Dec 23): Indic vowel signs kept, Arabic / Uthmani spelling folded.
 */
const VERSION = "v1";
const SEARCH_VERSION = "s2";
const DATA = `va-data-${VERSION}`;
const SEARCH = `va-search-${SEARCH_VERSION}`;
const PAGES = `va-pages-${VERSION}`;
const MAX_PAGES = 80;
const SAVED = "va-saved"; // offline downloads: scripture files
const AUDIO = "va-audio"; // offline downloads: recordings

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        for (const k of await caches.keys()) if (k.startsWith("va-") && ![DATA, PAGES, SAVED, AUDIO, SEARCH].includes(k)) await caches.delete(k);
        // Search files cached before SEARCH existed sit in the general cache: drop them (checked on each update; later ones go to SEARCH).
        const data = await caches.open(DATA);
        for (const r of await data.keys()) if (new URL(r.url).pathname.startsWith("/search/")) await data.delete(r);
      } finally {
        await self.clients.claim();
      }
    })(),
  );
});

const isData = (p) =>
  p.startsWith("/texts/") || p.startsWith("/search/") || /^\/ref\/.+\.json$/.test(p) || p.startsWith("/_next/static/") || /^\/(icon|apple-icon|favicon)/.test(p) || p === "/manifest.webmanifest";

async function staleWhileRevalidate(event, cacheName = DATA) {
  const req = event.request;
  const cache = await caches.open(cacheName);
  const saved = await caches.open(SAVED);
  const savedHit = new URL(req.url).pathname.startsWith("/texts/") ? await saved.match(req) : undefined;
  const hit = savedHit || (await cache.match(req));
  const net = fetch(req)
    .then((res) => {
      if (res.ok && res.status === 200) {
        // A downloaded file stays in the downloads cache (refreshed there); others go to the general one.
        // Saved in the background: the page gets the file as it arrives, not after it's been stored
        // (iPhones are slow to write the cache).
        event.waitUntil((savedHit ? saved : cache).put(req, res.clone()).catch(() => {}));
      }
      return res;
    })
    .catch(() => null);
  if (hit) {
    event.waitUntil(net); // let the background refresh finish even if the page is done with us
    return hit;
  }
  return (await net) || new Response("Offline", { status: 503 });
}

/**
 * Page / router payload: network first, else the cached copy. The key drops Next's ?_rsc= hash; the
 * router payload gets its own key via a query flag (the Cache API ignores URL fragments, so "#rsc"
 * would collide with the HTML entry).
 */
const CHAPTER = /^\/read\/[^/]+\/[^/]+\/[^/]+\/?$/;

async function networkFirst(event, url) {
  const req = event.request;
  const key = new URL(url);
  key.searchParams.delete("_rsc");
  if (req.headers.get("RSC")) key.searchParams.set("_rsc", "1");
  const cacheKey = key.href;
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(req);
    if (res.ok && res.status === 200) {
      // The page streams in right away; its offline copy is saved (and old ones trimmed) in the background.
      // Before, the page waited until it was fully downloaded and stored, slow on iPhones.
      const copy = res.clone();
      event.waitUntil(
        (async () => {
          await cache.put(cacheKey, copy);
          const keys = await cache.keys();
          for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PAGES))) await cache.delete(k);
        })().catch(() => {}),
      );
    }
    return res;
  } catch (e) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
    // A chapter never opened before: show another saved chapter page; the reader follows the address
    // bar (use-reader-state.ts) and reads the text from offline downloads. Only chapters (/read/<work>/<book>/<n>):
    // a work's or book's own page (/read/bible, /read/bible/jhn) is a plain page, not the reader.
    if (req.mode === "navigate" && CHAPTER.test(url.pathname)) {
      const keys = (await cache.keys()).filter((k) => {
        const u = new URL(k.url);
        return CHAPTER.test(u.pathname) && !u.searchParams.has("_rsc");
      });
      const shell = keys.length ? await cache.match(keys[keys.length - 1]) : null;
      if (shell) return shell;
    }
    throw e;
  }
}

/** A saved recording (or its timings): the whole file, or the bytes asked for in a Range header. */
async function savedAudio(req) {
  const hit = await (await caches.open(AUDIO)).match(req.url, { ignoreSearch: true }); // (?r=2: see recordings.ts)
  if (!hit) return fetch(req);
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (!range) return hit;
  const blob = await hit.blob();
  const size = blob.size;
  const start = range[1] === "" ? Math.max(0, size - Number(range[2])) : Number(range[1]);
  const end = range[1] !== "" && range[2] !== "" ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "content-type": hit.headers.get("content-type") || "audio/mpeg",
      "content-range": `bytes ${start}-${end}/${size}`,
      "content-length": String(end - start + 1),
      "accept-ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const p = url.pathname;
  // Offline downloads fetch with this flag: always the network, never a cached copy.
  if (url.searchParams.has("va-dl")) return;
  // The lists of recordings and of download sizes: kept so saved audio and sizes work offline.
  if (p === "/api/audio/index.json") return event.respondWith(staleWhileRevalidate(event, AUDIO));
  if (p === "/offline/index.json") return event.respondWith(staleWhileRevalidate(event));
  if (p.startsWith("/api/audio/") && /\.(mp3|json)$/.test(p) && !p.endsWith("index.json")) return event.respondWith(savedAudio(req));
  if (p.startsWith("/api/") || p.endsWith(".mp3") || p === "/sw.js") return;
  if (p.startsWith("/search/")) return event.respondWith(staleWhileRevalidate(event, SEARCH));
  if (isData(p)) return event.respondWith(staleWhileRevalidate(event));
  // Prefetches carry a partial payload: never cache (or serve) them as the page.
  if (req.headers.get("Next-Router-Prefetch") || req.headers.get("Next-Router-Segment-Prefetch")) return;
  if (req.mode === "navigate" || req.headers.get("RSC")) return event.respondWith(networkFirst(event, url));
});

/*
 * Daily verse notification (src/lib/push.ts, src/lib/push-server.ts; Skylar's OK, Dec 14). The push is an empty
 * knock; the day's verse comes from /daily-push.json (scripts/build-daily-push.mts: the Verse of the day lists, in
 * the same order). Tapping it opens the verse; "Turn off" forgets this device on the server and unsubscribes.
 */
async function todaysVerse() {
  let j = null;
  try {
    const res = await fetch("/daily-push.json", { cache: "no-cache" });
    if (res.ok) {
      j = await res.json();
      (await caches.open(DATA)).put("/daily-push.json", new Response(JSON.stringify(j))).catch(() => {});
    }
  } catch {}
  if (!j) {
    const hit = await (await caches.open(DATA)).match("/daily-push.json");
    if (hit) j = await hit.json();
  }
  if (!j) return null;
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const list = day < j.v2Start ? j.v1 : j.v2;
  const i = day < j.v2Start ? day : day - j.v2Start;
  return list[((i % list.length) + list.length) % list.length];
}

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let v = null;
      try {
        v = await todaysVerse();
      } catch {}
      // A push must always show something (browsers require it); without the list, a plain invitation.
      const title = v ? `Verse of the day · ${v.ref}` : "Verse of the day";
      await self.registration.showNotification(title, {
        body: v ? `“${v.text}”` : "Today’s verse is waiting for you.",
        icon: "/icon-192.png",
        badge: "/badge-96.png",
        tag: "va-daily",
        data: { url: v ? v.url : "/" },
        actions: [{ action: "off", title: "Turn off" }],
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.action === "off") {
    event.waitUntil(
      (async () => {
        const sub = await self.registration.pushManager.getSubscription();
        if (!sub) return;
        await fetch("/api/push", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
        await sub.unsubscribe().catch(() => {});
      })(),
    );
    return;
  }
  // A new window (or tab in the app): the reader's open page stays where it was.
  const url = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil(self.clients.openWindow(url));
});
