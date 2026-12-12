-- Anonymous daily totals for Verses Across (D1 database versesacross-stats, binding STATS_DB).
-- One row per day + kind + work + version; nothing about any person (no IPs, IDs, cookies or times of day).
CREATE TABLE IF NOT EXISTS daily (
  day TEXT NOT NULL,      -- YYYY-MM-DD (UTC)
  kind TEXT NOT NULL,     -- view | play | download | article (work "articles", version = the article's slug)
                          -- | visit (work "site", version "scriptures" or "library": browsers that opened the site that day, once each)
                          -- | helper (work "claude", version "questions": questions sent to Claude that day, the spend guard in src/app/api/ask)
  work TEXT NOT NULL,     -- e.g. bible
  version TEXT NOT NULL,  -- e.g. kjv
  lang TEXT NOT NULL,     -- the version's language, e.g. en
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, work, version)
);
