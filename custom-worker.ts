/**
 * The Worker's entry (wrangler.jsonc "main"): OpenNext's built worker for every request, plus the hourly cron
 * (wrangler.jsonc "triggers") that sends the daily verse notifications (src/lib/push-server.ts). Library Across
 * uses the same entry with no cron.
 */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- the file exists only after `opennextjs-cloudflare build`
// @ts-ignore: made by `opennextjs-cloudflare build` (missing before the first build)
import { default as handler } from "./.open-next/worker.js";
import { sendDuePushes, type PushEnv } from "./src/lib/push-server";

type Ctx = { waitUntil(p: Promise<unknown>): void };

export default {
  fetch: handler.fetch,
  async scheduled(_controller: unknown, env: PushEnv, ctx: Ctx) {
    ctx.waitUntil(
      sendDuePushes(env).then((t) => {
        if (t.due) console.log(`daily push: ${t.sent} sent, ${t.gone} gone, ${t.failed} failed of ${t.due} due`);
      }),
    );
  },
};
