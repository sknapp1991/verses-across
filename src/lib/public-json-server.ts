/**
 * A static JSON file of the site (public/...), read by a page rendered per request: on Cloudflare through the static
 * files binding (no trip out to the internet), under `next start` from the same server. Kept per server instance
 * (a miss isn't kept, so the next request tries again). Never read from disk: these pages render on the Worker, and
 * a disk read would pull public/ into the server's file trace.
 *
 * Used for /themes/refs.json (which themes a verse is in: the reader's "Appears in themes" line, the landing pages'
 * themes) and /offline/index.json (which versions have which book: the book pages' versions).
 */
import { headers } from "next/headers";
import { SITE } from "./seo-shared";

const cache = new Map<string, unknown>();

async function fetchPublic(path: string): Promise<unknown> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const assets = (getCloudflareContext().env as unknown as { ASSETS?: { fetch: (r: Request) => Promise<Response> } }).ASSETS;
    if (assets) {
      const res = await assets.fetch(new Request(`${SITE}${path}`));
      if (res.ok) return await res.json();
    }
  } catch {
    /* not on Cloudflare */
  }
  try {
    const h = await headers();
    const host = h.get("host");
    if (!host) return null;
    const res = await fetch(`${h.get("x-forwarded-proto") ?? "http"}://${host}${path}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/**
 * The file's JSON, or null when it can't be read (the page then leaves that part out). The value is kept, not the
 * pending request: on Workers a request whose client went away can be cancelled, and a promise kept from it could
 * leave later requests waiting forever. (Two requests at once may both read the file; that's fine.)
 */
export async function loadPublicJson<T>(path: string): Promise<T | null> {
  const hit = cache.get(path);
  if (hit !== undefined) return hit as T;
  const v = await fetchPublic(path);
  if (v != null) cache.set(path, v);
  return (v ?? null) as T | null;
}
