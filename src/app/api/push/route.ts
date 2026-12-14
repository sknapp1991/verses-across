/**
 * Daily verse notification sign-up (src/lib/push.ts sends; src/lib/push-server.ts sends the pushes).
 * POST { endpoint, hour, tz }: subscribe, or change the hour. DELETE { endpoint }: forget this device.
 * Stored: the push service's address for the device, the hour, the time zone. The IP is used only for the rate
 * limit and never stored. Only the site's own pages can call this.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { SITE_SIDE } from "@/lib/site";
import { allowedEndpoint, ensureTable, validTimeZone, type PushEnv } from "@/lib/push-server";

/** Well above real use for now; raise it (and push-server.ts PER_RUN, LIMIT) when the sign-ups get near. */
const MAX_ROWS = 15000;

type Limiter = { limit(o: { key: string }): Promise<{ success: boolean }> };

async function guard(request: Request): Promise<{ env: PushEnv; body: Record<string, unknown> } | Response> {
  let env: PushEnv & { SYNC_LIMIT?: Limiter } = {};
  try {
    env = getCloudflareContext().env as unknown as typeof env;
  } catch {
    /* not on Cloudflare */
  }
  if (!env.STATS_DB || SITE_SIDE === "library") return new Response(null, { status: 503 }); // Verses Across only
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });
  if (!site && request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  if (env.SYNC_LIMIT && !(await env.SYNC_LIMIT.limit({ key: `push:${ip}` }).catch(() => ({ success: true }))).success) return new Response(null, { status: 429 });
  const raw = await request.text();
  if (raw.length > 2000) return new Response(null, { status: 413 });
  try {
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || typeof body.endpoint !== "string" || !allowedEndpoint(body.endpoint)) return new Response(null, { status: 400 });
    await ensureTable(env.STATS_DB);
    return { env, body };
  } catch {
    return new Response(null, { status: 400 });
  }
}

export async function POST(request: Request) {
  const g = await guard(request);
  if (g instanceof Response) return g;
  const { env, body } = g;
  const hour = body.hour;
  const tz = body.tz;
  if (typeof hour !== "number" || !Number.isInteger(hour) || hour < 0 || hour > 23 || typeof tz !== "string" || !validTimeZone(tz)) return new Response(null, { status: 400 });
  // A ceiling on rows (the endpoint isn't checked with the push service here): past it, only changes to a row already there.
  const n = await env.STATS_DB!.prepare("SELECT COUNT(*) AS n, SUM(endpoint = ?) AS mine FROM push_subs").bind(body.endpoint).all<{ n: number; mine: number }>();
  const c = n.results[0];
  if (c && c.n >= MAX_ROWS && !c.mine) return new Response(null, { status: 503 });
  // Turned on after today's hour has passed: the first one comes tomorrow, not in the next few minutes.
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]),
  );
  const today = `${p.year}-${p.month}-${p.day}`;
  const skipToday = Number(p.hour) >= hour ? today : null;
  await env
    .STATS_DB!.prepare(
      "INSERT INTO push_subs (endpoint, hour, tz, last_day, fails, created) VALUES (?, ?, ?, ?, 0, ?) ON CONFLICT(endpoint) DO UPDATE SET hour = excluded.hour, tz = excluded.tz, last_day = COALESCE(excluded.last_day, push_subs.last_day), fails = 0",
    )
    .bind(body.endpoint, hour, tz, skipToday, today)
    .run();
  return new Response(null, { status: 204 });
}

export async function DELETE(request: Request) {
  const g = await guard(request);
  if (g instanceof Response) return g;
  await g.env.STATS_DB!.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(g.body.endpoint).run();
  return new Response(null, { status: 204 });
}
