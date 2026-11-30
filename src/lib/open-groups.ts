/**
 * The open groups directory (Social phase 1, my brother's ask, hub 8b52699996be4a81): a study group's leader can list
 * it, and anyone can browse the list and join. Shared by the site's server (src/lib/group-listings-server.ts), the
 * group settings (src/components/groups-section.tsx) and the directory page (src/components/find-group.tsx).
 *
 * The list never carries a group's code or its storage id: the code comes only from POST /api/groups/open/<lid>/join,
 * which is rate-limited per visitor and per listing. The numbers here are the only copy: the about page, the hub
 * (hub/src/index.ts imports this file) and the wrangler comment refer to them.
 */

/**
 * Whether a group that already has people and a chat may be listed (with a strong warning first), or only a fresh
 * group made to be open (just its leader, no chat yet). Pending my brother's decision: flip this one switch.
 */
export const ALLOW_EXISTING_GROUPS = true;

export const LISTING = {
  name: 60,
  description: 280,
  /** A report's note. */
  note: 500,
  /** Listings per site. */
  cap: 1000,
  /** Groups this full (or fuller) aren't shown. */
  full: 50,
  /** Different people (ip64) given a listing's code in any 60 minutes. */
  joinsPerHour: 30,
  /** Seconds between two updates of one listing. */
  updateGapSec: 30,
  /** Different reporters in `reviewDays` days that put a listing up for review. */
  reviewAt: 3,
  reviewDays: 7,
  /** New listings a day from one person (ip64). */
  newPerDay: 3,
  /** New listings a day on one site before new ones wait for the team's OK (status review). */
  siteNewPerDay: 50,
  /** Listings waiting for the team on one site before new ones (past the day's brake) are refused. */
  reviewQueueMax: 100,
  /** Listings put up for review by reports, automatically, per site per day (beyond that they're only flagged). */
  autoReviewsPerDay: 10,
  /** Minutes a joiner's hashed address is kept (the 60-minute window, and some slack). */
  joinKeepMin: 120,
  /** Days a report is kept. */
  reportKeepDays: 90,
  /** Days of chat history a new member can read (the chat route's MAX_AGE). */
  chatDays: 90,
  /** The PUT body, at most. */
  bodyMax: 4096,
} as const;

export const REPORT_REASONS = [
  { id: "spam", label: "Spam or advertising" },
  { id: "offensive", label: "Hateful or offensive" },
  { id: "unsafe", label: "Unsafe, or aimed at children" },
  { id: "not-reading", label: "Not a reading group" },
  { id: "other", label: "Something else" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["id"];

/** listed: in the directory; review: reported by several people, out of the list until the team looks; hidden: taken
 * down by the team (the leader can't list it again). */
export type ListingStatus = "listed" | "review" | "hidden";

/** What a leader sends (PUT /api/group/<gid>/listing), besides the group's code. */
export type ListingInput = { name: string; tradition: string; work?: string | null; book?: string | null; plan?: string | null; description: string };

/** One card in the directory (GET /api/groups/open). Never the code or the group's storage id. */
export type PublicListing = {
  lid: string;
  name: string;
  tradition: string;
  work: string | null;
  book: string | null;
  plan: string | null;
  description: string;
  members: number;
  /** The day (YYYY-MM-DD) someone in the group was last there. */
  lastActive: string | null;
  created: string;
};

/** The listing as the group's own members see it (GET /api/group/<gid>/listing). */
export type OwnListing = Omit<PublicListing, "created"> & { status: ListingStatus; listed: boolean };

export const LID = /^[a-f0-9]{16}$/;
export const PLAN_ID = /^[a-z0-9-]{1,40}$/;
