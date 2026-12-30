/**
 * "Reuse this text" downloads (src/lib/reuse.ts): a whole version as plain text, JSON or (Bibles) a zip of USFM files,
 *
 *   /api/reuse/<work>/<version>.txt   /api/reuse/<work>/<version>.json   /api/reuse/bible/<version>.usfm.zip
 *
 * made on the fly from the book files the site already serves (public/texts/<work>/<version>/<book>.json, read
 * through the static files binding: nothing new is stored anywhere but the free Cache API). Built a book at a time,
 * so a whole Bible never sits in memory at once; the zip holds one book's text at a time plus its compressed books.
 *
 * Requests: the book list (/offline/index.json, kept per server instance), then one static-file read per book (66-81
 * for a Bible; the most books any version has is in the report of scripts/test-reuse.mts), plus a cache look-up and
 * store. On a deploy built by Workers Builds (a commit id to key on), a version up to CACHE_MAX is streamed into this
 * data centre's cache first, without being held whole, and answered from there; bigger ones, and other builds, are
 * streamed straight to the reader. Browsers and shared caches may keep a download a day. HEAD answers the headers only.
 * Only versions whose licence allows passing copies on (reuseOf), and only this site's: anything else is a 404 with
 * the reason.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { booksOfWork, getVersion, sideOfWork } from "@/lib/catalog";
import { reuseOf } from "@/lib/reuse";
import { jsonBook, jsonHead, JSON_TAIL, textBook, textHeader, usfmBook, usfmFileName, zipEnd, zipEntry, type ExportBook, type ExportMeta, type PackedBook, type ZipRecord } from "@/lib/reuse-export";
import { loadPublicJson } from "@/lib/public-json-server";
import type { OfflineIndex } from "@/lib/landing";
import { ORIGINS, SITE_NAME, SITE_ORIGIN, SITE_SIDE } from "@/lib/site";

const FILE = /^([a-z0-9][a-z0-9-]*)\.(txt|json|usfm\.zip)$/;
/** The commit this deploy was built from; "local" off Workers Builds, where nothing is cached (no key to keep builds apart). */
const BUILD = process.env.NEXT_PUBLIC_BUILD ?? "local";
const CACHE_MAX = 12e6;

type Assets = { fetch: (r: Request) => Promise<Response> };
type EdgeCache = { match(r: Request): Promise<Response | undefined>; put(r: Request, res: Response): Promise<void> };
type Fmt = "txt" | "json" | "usfm.zip";

function assetsBinding(): Assets | undefined {
  try {
    return (getCloudflareContext().env as unknown as { ASSETS?: Assets }).ASSETS;
  } catch {
    return undefined;
  }
}

const text = (body: string, status: number, extra: Record<string, string> = {}) =>
  new Response(`${body}\n`, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600", ...extra } });

type Plan = { res: Response } | { headers: Headers; key: Request; bytes: number; make: () => ReadableStream<Uint8Array> };

/** Check the address and work out what to send; `make` builds the file's stream (called only for GET). */
async function plan(request: Request, work: string, file: string): Promise<Plan> {
  const m = FILE.exec(file);
  const v = m ? getVersion(m[1]) : undefined;
  if (!m || !v || v.work !== work) return { res: text("No such text.", 404) };
  if (sideOfWork(work) !== SITE_SIDE) return { res: text(`This text is on ${ORIGINS[sideOfWork(work)]}/api/reuse/${work}/${file}`, 404) };
  const fmt = m[2] as Fmt;
  const reuse = reuseOf(v, SITE_ORIGIN);
  if (!reuse.ok) return { res: text(reuse.why, 404) };
  if (fmt === "usfm.zip" && !reuse.formats.includes("usfm")) return { res: text("USFM is offered for Bibles only.", 404) };

  // the version's books, in reading order, that it actually has (the offline-downloads index lists its book files)
  const index = await loadPublicJson<OfflineIndex>("/offline/index.json");
  const entry = index?.texts[`${work}/${v.id}`];
  if (!entry?.books) return { res: text("The list of books couldn't be read; try again soon.", 503, { "retry-after": "60", "cache-control": "no-store" }) };
  const has = entry.books;
  const order = booksOfWork(work);
  const ids = [...order.filter((b) => has[b.id]).map((b) => b.id), ...Object.keys(has).filter((id) => !order.some((b) => b.id === id)).sort()];
  const nameOf = new Map(order.map((b) => [b.id, b.name]));
  const assets = assetsBinding();
  const origin = new URL(request.url).origin;

  async function book(id: string): Promise<ExportBook> {
    const path = `/texts/${work}/${v!.id}/${id}.json`;
    const res = assets ? await assets.fetch(new Request(`${SITE_ORIGIN}${path}`)) : await fetch(`${origin}${path}`);
    if (!res.ok) throw new Error(`book ${id}: ${res.status}`);
    return { id, name: nameOf.get(id) ?? id, data: (await res.json()) as PackedBook };
  }

  const meta: ExportMeta = { version: v, credit: reuse.credit, ours: reuse.ours, site: SITE_NAME, url: `${SITE_ORIGIN}/reuse/${v.id}` };
  const make = () => {
    const enc = new TextEncoder();
    let i = 0;
    let offset = 0;
    const recs: ZipRecord[] = [];
    return new ReadableStream<Uint8Array>({
      start(c) {
        if (fmt === "txt") c.enqueue(enc.encode(textHeader(meta)));
        if (fmt === "json") c.enqueue(enc.encode(jsonHead(meta)));
      },
      // one book per pull: the reader asks for more only as it takes what it has
      async pull(c) {
        try {
          if (i < ids.length) {
            const b = await book(ids[i]);
            if (fmt === "txt") c.enqueue(enc.encode(`\n${textBook(b)}`));
            else if (fmt === "json") c.enqueue(enc.encode(jsonBook(b, i === 0)));
            else {
              const at = order.findIndex((x) => x.id === b.id);
              const z = await zipEntry(usfmFileName(at >= 0 ? at : 90 + i, b.id), enc.encode(usfmBook(b, meta)), offset);
              recs.push(z.rec);
              offset += z.bytes.length;
              c.enqueue(z.bytes);
            }
            i++;
            return;
          }
          if (fmt === "json") c.enqueue(enc.encode(JSON_TAIL));
          if (fmt === "usfm.zip") c.enqueue(zipEnd(recs, offset));
          c.close();
        } catch (e) {
          // a cut-off file must not look whole: fail the download (and so never store it)
          c.error(e);
        }
      },
    });
  };

  const name = `${SITE_NAME.replace(/\s+/g, "-")}-${v.id}.${fmt}`;
  const headers = new Headers({
    "content-type": fmt === "txt" ? "text/plain; charset=utf-8" : fmt === "json" ? "application/json; charset=utf-8" : "application/zip",
    "content-disposition": `attachment; filename="${name}"`,
    // texts change only with a deploy: a day in browsers and shared caches
    "cache-control": "public, max-age=86400",
    "x-content-type-options": "nosniff",
    "access-control-allow-origin": "*",
  });
  const key = new Request(`${origin}/api/reuse/${work}/${file}?build=${BUILD}`);
  return { headers, key, bytes: entry.bytes ?? Infinity, make };
}

type Params = { params: Promise<{ work: string; file: string }> };

export async function HEAD(request: Request, ctx: Params) {
  const { work, file } = await ctx.params;
  const p = await plan(request, work, file);
  return "res" in p ? new Response(null, { status: p.res.status, headers: p.res.headers }) : new Response(null, { headers: p.headers });
}

export async function GET(request: Request, ctx: Params) {
  const { work, file } = await ctx.params;
  const p = await plan(request, work, file);
  if ("res" in p) return p.res;
  const edge = BUILD === "local" ? undefined : (globalThis as { caches?: { default?: EdgeCache } }).caches?.default;
  if (!edge || p.bytes > CACHE_MAX) return new Response(p.make(), { headers: p.headers });
  const hit = await edge.match(p.key).catch(() => undefined);
  if (hit) return hit;
  // stream it into the cache (never held whole here), then answer from the cache; if storing fails, build it again
  // straight to the reader
  const stored = await edge
    .put(p.key, new Response(p.make(), { headers: p.headers }))
    .then(() => edge.match(p.key))
    .catch(() => undefined);
  return stored ?? new Response(p.make(), { headers: p.headers });
}
