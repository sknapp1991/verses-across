import { SITE_SIDE } from "@/lib/site";
import { articleFeedResponse } from "@/lib/article-feed";
import type { ArticleSummary } from "@/lib/articles";
import index from "../../../../public/articles/index.json";

/**
 * /articles/feed.xml: the RSS feed of published articles (src/lib/article-feed.ts), built once, at build time.
 * Articles are Verses Across's: Library Across answers 404 here (its /articles pages send readers to Verses Across).
 */
export const dynamic = "force-static";

export function GET() {
  return articleFeedResponse(SITE_SIDE, index as ArticleSummary[]);
}
