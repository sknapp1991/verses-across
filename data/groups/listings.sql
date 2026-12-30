-- The open groups directory (D1 database versesacross-stats, binding STATS_DB; Social phase 1, hub 8b52699996be4a81).
-- For reference only: the site (src/lib/group-listings-server.ts) and the hub (hub/src/index.ts) create these tables
-- themselves the first time they need them (CREATE TABLE IF NOT EXISTS), so no manual migration is needed.
-- scripts/test-group-listings.mts checks that all three copies of these statements stay the same.
-- The limits (codes an hour, reports for a review, new listings a day…) are LISTING in src/lib/open-groups.ts.
--
-- Privacy: code is never sent to the public list or to the hub, and is NULL while a group is unlisted or hidden. gid
-- (the group's storage id) is never public and never sent to the hub's page; the hub's daily sweep reads it only to
-- find the group's keys in the sync bucket's list (LIST ONLY) and count its members. No IP addresses are stored. People
-- are told apart by ip64 (an IPv4 address, or the first 4 hextets of an IPv6 one), only ever hashed with a random salt
-- (group_listing_meta):
--   a report's who   = SHA-256(ip64 | lid | salt)          (one report per person per listing, whatever the day)
--   a join's who     = SHA-256(ip64 | lid | salt)          (kept with the time for about 2 hours)
--   a creator        = SHA-256(ip64 | day | salt)          (kept in group_listing_creates for the day only)
CREATE TABLE IF NOT EXISTS group_listings (
  lid TEXT PRIMARY KEY,                -- random 16 hex: the listing's public id
  gid TEXT NOT NULL UNIQUE,            -- the group's storage id (never public)
  code TEXT,                           -- the group's code; NULL when unlisted or hidden (never selected by the hub)
  site TEXT NOT NULL,                  -- scriptures | library
  name TEXT NOT NULL,                  -- at most 60
  tradition TEXT NOT NULL,             -- a tradition (or Library shelf) id from the catalog
  work TEXT,                           -- the group's focus book, as the leader's app sends it
  book TEXT,
  plan TEXT,                           -- a reading plan id (src/lib/plans.ts), optional
  description TEXT NOT NULL DEFAULT '',-- at most 280, no links, emails, @handles or phone numbers
  members INTEGER NOT NULL DEFAULT 0,  -- member cards in the group (from the storage list)
  last_active TEXT,                    -- YYYY-MM-DD: the newest card, details or chat write
  owner_seen TEXT,                     -- ISO: when the leader's card was last written
  stats_at TEXT,                       -- ISO: when the site last worked out members, last_active and owner_seen
  status TEXT NOT NULL DEFAULT 'listed', -- listed | review (reported, or past the site's new listings for the day) | hidden
  reports INTEGER NOT NULL DEFAULT 0,  -- open reports
  mod_note TEXT,
  mod_by TEXT,
  mod_at TEXT,                         -- set once the team decided on it: reports then only flag it
  created TEXT NOT NULL,
  updated TEXT NOT NULL,
  creator TEXT,                        -- always NULL (the creator hash stays in group_listing_creates, for the day)
  auto_review TEXT                     -- YYYY-MM-DD it was put up for review by reports (at most 10 a site a day)
);
CREATE INDEX IF NOT EXISTS group_listings_list ON group_listings (site, status, last_active);
CREATE INDEX IF NOT EXISTS group_listings_stats ON group_listings (stats_at);
CREATE TABLE IF NOT EXISTS group_listing_reports (
  id TEXT PRIMARY KEY,
  lid TEXT NOT NULL,
  received TEXT NOT NULL,              -- ISO; kept 90 days, and removed with their listing
  reason TEXT NOT NULL,                -- spam | offensive | unsafe | not-reading | other
  note TEXT NOT NULL DEFAULT '',       -- at most 500
  who TEXT NOT NULL,                   -- SHA-256(ip64 | lid | salt): one report per person per listing
  status TEXT NOT NULL DEFAULT 'new'   -- new | dismissed | actioned
);
CREATE INDEX IF NOT EXISTS group_listing_reports_lid ON group_listing_reports (lid, status, received);
CREATE UNIQUE INDEX IF NOT EXISTS group_listing_reports_who ON group_listing_reports (lid, who);
-- who was given a listing's code, and when (at most 30 different people in any 60 minutes); kept about 2 hours
CREATE TABLE IF NOT EXISTS group_listing_joins (
  lid TEXT NOT NULL,
  who TEXT NOT NULL,                   -- SHA-256(ip64 | lid | salt)
  at TEXT NOT NULL,                    -- ISO: when they were counted
  PRIMARY KEY (lid, who)
);
CREATE INDEX IF NOT EXISTS group_listing_joins_at ON group_listing_joins (lid, at);
-- new listings today, per person and site (at most 3; past 50 on a site, new ones wait for the team); kept for the day
CREATE TABLE IF NOT EXISTS group_listing_creates (
  creator TEXT NOT NULL,               -- SHA-256(ip64 | day | salt)
  site TEXT NOT NULL,
  day TEXT NOT NULL,                   -- YYYY-MM-DD (UTC)
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (creator, site, day)
);
CREATE INDEX IF NOT EXISTS group_listing_creates_day ON group_listing_creates (site, day);
CREATE TABLE IF NOT EXISTS group_listing_meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
-- (Dec 22) one reported chat message, from a member of any group (listed or not). The chat is sealed: the server can't
-- read it, so `text` is there only when the reporter chose to send the words. Never the reporter's address, and their
-- member id only inside the salted hash `who`.
CREATE TABLE IF NOT EXISTS group_message_reports (
  id TEXT PRIMARY KEY,                 -- random 16 hex
  gid TEXT NOT NULL,                   -- the group's storage id (never sent to the hub's page)
  msg TEXT NOT NULL,                   -- the message's id in the group's chat log
  ct_hash TEXT NOT NULL,               -- SHA-256 of the message's sealed bytes (it existed; not its words)
  whisper INTEGER NOT NULL DEFAULT 0,  -- 1: a whisper, reported by the one it was sent to
  received TEXT NOT NULL,              -- ISO
  reason TEXT NOT NULL,                -- harassment | offensive | sexual | spam | unsafe | other
  note TEXT NOT NULL DEFAULT '',       -- at most 500
  text TEXT,                           -- the message's words as the reporter sent them (at most 1000), or NULL
  who TEXT NOT NULL,                   -- SHA-256(member id | gid:msg | salt): one report per member per message
  status TEXT NOT NULL DEFAULT 'new'   -- new | dismissed | actioned
);
CREATE INDEX IF NOT EXISTS group_message_reports_new ON group_message_reports (status, received);
CREATE UNIQUE INDEX IF NOT EXISTS group_message_reports_who ON group_message_reports (gid, msg, who);
-- (Dec 29) a report of a message its sender took back: that sender's anonymous member number, from the take-back record
-- (which ages out after 90 days); deleted with its report. Reports of messages still in the chat have no row here.
CREATE TABLE IF NOT EXISTS group_message_report_senders (
  report TEXT PRIMARY KEY,             -- group_message_reports.id
  sender TEXT NOT NULL                 -- the sender's member id (SHA-256 of a secret only their device holds)
);
