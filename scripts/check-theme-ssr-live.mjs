/**
 * After a deploy: do the live theme pages have their passages in the HTML? (src/lib/themes-server.ts)
 * Fetches 3 theme pages and fails if one still shows "Loading the passages" or has no /read/ links.
 *
 *   node scripts/check-theme-ssr-live.mjs                     (versesacross.com)
 *   node scripts/check-theme-ssr-live.mjs https://libraryacross.com coming-of-age revenge
 */
const [origin = "https://versesacross.com", ...given] = process.argv.slice(2);
const ids = given.length ? given : ["forgiveness", "creation", "mercy"];
let failed = 0;
for (const id of ids) {
  const url = `${origin}/themes/${id}`;
  try {
    const res = await fetch(url, { headers: { "user-agent": "theme-ssr-check" } });
    const html = await res.text();
    const links = (html.match(/href="\/read\/[^"]*#v[^"]*"/g) ?? []).length;
    const problems = [
      !res.ok && `HTTP ${res.status}`,
      html.includes("Loading the passages") && '"Loading the passages" in the HTML',
      !links && "no /read/ links",
      !html.includes("BreadcrumbList") && "no BreadcrumbList",
      html.includes("{~") && "a {~...~} marker in the text",
    ].filter(Boolean);
    if (problems.length) failed++;
    console.log(`${problems.length ? "FAIL" : "ok  "} ${url}: ${links} reader links${problems.length ? ` (${problems.join("; ")})` : ""}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${url}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
