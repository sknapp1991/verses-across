import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off: it hangs in the Cloudflare Workers runtime (OpenNext 1.20, Nov 2026).
  // Pages here are client-rendered shells over static text files, so nothing depends on it.
  // Allow phones on the same Wi-Fi to load dev assets.
  // Which build a feedback report came from (Workers Builds sets the commit; "local" otherwise).
  env: { NEXT_PUBLIC_BUILD: (process.env.WORKERS_CI_COMMIT_SHA ?? "local").slice(0, 9) },
  // Theme pages read public/themes/<id>.json from disk while prerendering (src/lib/themes-server.ts); the Worker
  // never reads them that way, so keep them out of the server trace. (Route keys are globs: [id] is escaped.)
  // The language pages read data/texts while prerendering (src/lib/language-scope-server.ts): the same, for data/texts.
  outputFileTracingExcludes: { "/themes/\\[id\\]": ["./public/themes/**"], "/languages/\\[code\\]": ["./data/texts/**"] },
  // The works' and books' own pages (/read/bible, /read/bible/jhn; src/app/read/(landing)) are rendered per request
  // but change only with a deploy: shared caches may keep them an hour. Exactly one or two segments after /read, so
  // never a chapter (/read/bible/jhn/3) or the app's /read. (OpenNext gives next.config headers priority over the
  // page's own "no-store"; next start keeps a Cache-Control that's already set: send-payload.js.)
  async headers() {
    const cache = [{ key: "Cache-Control", value: "public, s-maxage=3600, stale-while-revalidate=86400" }];
    return [
      { source: "/read/:work", headers: cache },
      { source: "/read/:work/:book", headers: cache },
      // (Dec 30) a version's "Reuse this text" page (src/app/reuse/[version]): changes only with a deploy too
      { source: "/reuse/:version", headers: cache },
      // (Dec 30) the languages' pages (src/app/languages): built ahead of time, change only with a deploy
      { source: "/languages", headers: cache },
      { source: "/languages/:code", headers: cache },
    ];
  },
  allowedDevOrigins:["192.168.*.*", "10.*.*.*", "172.16.*.*"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings (env vars, later KV etc.) like production does.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
