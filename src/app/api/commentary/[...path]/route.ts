/**
 * Classic commentaries (src/components/commentary-panel.tsx, ROADMAP ST3): one JSON file per chapter plus each book's
 * introduction, uploaded by scripts/upload-commentary.ts to the R2 bucket (binding AUDIO) under commentary/<id>/….
 * Only published commentaries are served (src/lib/commentary.ts servedIds: Clarke and Barnes; Matthew Henry and JFB
 * once CCEL says yes). Under /api/, which robots.txt keeps out of search engines; the files are data, not pages.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { servedIds } from "@/lib/commentary";

type R2Object = { httpEtag: string; body?: ReadableStream; size: number };
type R2BucketLike = { get(key: string, opts?: { onlyIf?: Headers }): Promise<R2Object | null> };

const KEY = /^([a-z]+)\/[a-z0-9]{3}\/(?:\d{1,3}|intro)\.json$/;
const SERVED = new Set<string>(servedIds());

export async function GET(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const key = path.join("/");
  const m = KEY.exec(key);
  if (!m || !SERVED.has(m[1])) return new Response("Not found", { status: 404 });
  let bucket: R2BucketLike | undefined;
  try {
    bucket = (getCloudflareContext().env as unknown as { AUDIO?: R2BucketLike }).AUDIO;
  } catch {
    bucket = undefined;
  }
  if (!bucket) return new Response("Not configured", { status: 404 });
  let obj: R2Object | null;
  try {
    obj = await bucket.get(`commentary/${key}`, { onlyIf: request.headers });
  } catch {
    // R2 unreachable for a moment: not a missing file (the panel says "check the connection and try again")
    return new Response("Unavailable", { status: 503, headers: { "retry-after": "30", "cache-control": "no-store" } });
  }
  if (!obj) return new Response("Not found", { status: 404 });
  const headers = new Headers({
    "content-type": "application/json",
    etag: obj.httpEtag,
    // Rarely re-uploaded, and the panel asks with ?v=<the manifest's hash>: a week in caches, then checked again.
    "cache-control": "public, max-age=604800",
    "x-robots-tag": "noindex",
  });
  if (!obj.body) return new Response(null, { status: 304, headers });
  return new Response(obj.body, { status: 200, headers });
}
