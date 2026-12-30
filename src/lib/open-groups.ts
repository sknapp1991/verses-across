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

/**
 * Reporting one chat message (Dec 22: safety in groups, docs/psychology-for-people-and-ai.md rec. 6). Stored next to the
 * listing reports (group_message_reports); the server can't read the chat, so the words go only if the reader ticks it.
 */
export const MESSAGE_REPORT_REASONS = [
  { id: "harassment", label: "Harassing or bullying" },
  { id: "offensive", label: "Hateful or offensive" },
  { id: "sexual", label: "Sexual" },
  { id: "spam", label: "Spam or selling" },
  { id: "unsafe", label: "Unsafe, or aimed at children" },
  { id: "other", label: "Something else" },
] as const;
export type MessageReportReason = (typeof MESSAGE_REPORT_REASONS)[number]["id"];
/** A chat message's words in a report, at most (the chat's own limit). */
export const MESSAGE_TEXT_MAX = 1000;
/** A chat message id as the chat route makes it (12 characters of a UUID). */
export const MSG_ID = /^[0-9a-f-]{8,40}$/;
/** How long chat messages are shown (and a taken-back message's tombstone kept): 90 days. (Dec 29: shared here so the
 * server, group-server.ts, and the app, note-share.ts, use the same number.) */
export const CHAT_MAX_AGE = 90 * 86400_000;
/** The chat log keeps its newest this many messages (group-server.ts postChat; the app tells a trim from a take-back by it). */
export const CHAT_KEEP = 300;
/** (Dec 29, Fable) Take-backs per sender per group per day, at most: so a sender can't flood out records of what they took back. */
export const TAKE_BACKS_PER_DAY = 20;
/** (Fable, Dec 29, round 3) Take-back records kept per group at most (member ids are free, so the per-sender cap alone
 * doesn't bound them); more are refused until old ones pass 90 days. */
export const TAKE_BACKS_PER_GROUP = 2000;
/** (Dec 29, Fable follow-up) Take-back records one member is shown when their chat opens (the newest; GET chat/gone). */
export const TAKEN_BACK_LIST_MAX = 50;
/**
 * (Dec 29, Fable follow-up) Chat posts per member per group in any 60 minutes, at most (counted from the log itself), so
 * one member can't push everyone else's messages out of the 300 kept by posting junk. A network is also limited to 20
 * posts a minute (group-listings-server.ts chatPostLimited).
 */
export const CHAT_POSTS_PER_HOUR = 60;
/** (Fable, Dec 29) A member who joined under an hour ago: at most this many posts in that hour (ids are free to make). */
export const CHAT_POSTS_NEW_MEMBER = 20;

/**
 * The group norms (Dec 22, rec. 6: posted norms cut harassment and help newcomers join in, Matias 2019): shown at the top
 * of every group chat and in the open groups directory. A leader may add one line of their own (GroupMeta.norm).
 */
export const GROUP_NORMS = "Be kind. Stay with the texts and the reading. Respect every tradition. No harassment, nothing sexual, no selling.";
export const NORM_LINE_MAX = 140;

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
