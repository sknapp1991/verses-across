import { SITE } from "@/lib/seo-shared";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";

// /llms.txt (llmstxt.org): a plain-text map of the site for AI tools and people building on it. Asked for by a
// developer reusing our texts (via the owner, Dec 30). Built once per deploy; no numbers that could go stale.
export const dynamic = "force-static";

export function GET() {
  const scriptures = SITE_SIDE === "scriptures";
  const lines = [
    `# ${SITE_NAME}`,
    "",
    scriptures
      ? "> A free, ad-free reader for the Bible and the sacred texts of many traditions, in many languages, side by side. Every text says where it came from and under what licence."
      : "> A free, ad-free reader for public-domain books, with the same tools as its sister site Verses Across. Every book says where it came from.",
    "",
    "Texts are read at /read/<work>/<book>/<chapter>?v=<version>. Labels on each text say what it is: a human translation, a public-domain edition, an AI translation (labelled, with its method), or a text shown exactly as published.",
    "",
    "## Reuse",
    "",
    `- [Take it and build your own](${SITE}/reuse): what anyone may take (${scriptures ? "texts, our AI translations, verse maps, word numbers, errata, code" : "texts, errata, code"}), under what licence, and how to credit it`,
    scriptures
      ? `- [One version's downloads](${SITE}/reuse/kjv): /reuse/<version> gives plain text and JSON, and USFM for Bibles, for every openly licensed version, with its licence and a credit line to copy; texts we can't pass on are not offered and say why`
      : "- /reuse/<version> gives plain text and JSON for every openly licensed book, with its licence and a credit line to copy; books we can't pass on are not offered and say why",
    `- [Source code and data](https://github.com/sknapp1991/verses-across): AGPL code; each text keeps its own licence (LICENSES.md)`,
    "",
    "## Find things",
    "",
    `- [Languages](${SITE}/languages): every language carried, with each version in it`,
    `- [Sitemap](${SITE}/sitemap.xml)`,
    scriptures ? `- [How our AI translations are made and checked](${SITE}/about/ai-translations)` : `- [About](${SITE}/about)`,
    "",
    "## Please",
    "",
    "- Credit the publisher of each text first, as its /reuse page shows.",
    "- Quote texts marked \"shown as published\" word for word or not at all.",
    "- Report mistakes with the feedback button on any page, or a GitHub issue.",
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
