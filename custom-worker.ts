/**
 * The Worker's entry (wrangler.jsonc "main"): OpenNext's built worker for every request, plus the hourly cron
 * (wrangler.jsonc "triggers") that sends the daily verse notifications (src/lib/push-server.ts) and, once a day at
 * 03:00 UTC, the study groups' housekeeping (src/lib/group-housekeeping.ts: old hand-offs and new groups a failed move
 * left behind; Dec 23). Library Across uses the same entry with no cron (the sync bucket is shared, so one run covers
 * both sites).
 */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- the file exists only after `opennextjs-cloudflare build`
// @ts-ignore: made by `opennextjs-cloudflare build` (missing before the first build)
import { default as handler } from "./.open-next/worker.js";
import { sendDuePushes, type PushEnv } from "./src/lib/push-server";
import { groupHousekeeping } from "./src/lib/group-housekeeping";
import type { Bucket } from "./src/lib/sync-server";

type Ctx = { waitUntil(p: Promise<unknown>): void };

export default {
  fetch: handler.fetch,
  async scheduled(_controller: unknown, env: PushEnv & { SYNC?: Bucket }, ctx: Ctx) {
    ctx.waitUntil(
      sendDuePushes(env).then((t) => {
        if (t.due) console.log(`daily push: ${t.sent} sent, ${t.gone} gone, ${t.failed} failed of ${t.due} due`);
      }),
    );
    if (env.SYNC && new Date().getUTCHours() === 3)
      ctx.waitUntil(
        groupHousekeeping(env.SYNC)
          .then((r) => console.log(`group housekeeping: ${r.handoffs} hand-offs, ${r.orphans} unused new groups (${r.deleted} objects), ${r.notes} move notes${r.complete ? "" : " (more next time)"}`))
          .catch((e) => console.error("group housekeeping failed", (e as Error).message)),
      );
  },
};
