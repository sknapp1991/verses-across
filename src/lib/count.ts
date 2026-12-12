"use client";
/**
 * Anonymous counts (src/app/api/count): a chapter view, a read-along play or an offline download adds
 * one to that day's total for the work and version. Nothing identifies the person: no ID, no cookie;
 * the same chapter is counted once per tab per day. Sent with sendBeacon so it never slows the page.
 */
import { isPrivate } from "./privacy";

const seen = new Set<string>();

export function count(kind: "view" | "play" | "download", work: string, versions: string[]) {
  versions = versions.filter(Boolean);
  if (typeof window === "undefined" || process.env.NODE_ENV !== "production" || !versions.length) return;
  if (isPrivate()) return; // Private mode: not even anonymous counts
  const body = JSON.stringify({ kind, work, versions: versions.slice(0, 8) });
  try {
    if (navigator.sendBeacon?.("/api/count", new Blob([body], { type: "application/json" }))) return;
  } catch {
    /* fall through */
  }
  void fetch("/api/count", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
}

/** An article opened: once per tab per day for the same article (counts only published ones; the server checks). */
export function countArticle(slug: string) {
  const k = `${new Date().toISOString().slice(0, 10)}|article|${slug}`;
  if (seen.has(k) || typeof window === "undefined" || process.env.NODE_ENV !== "production" || isPrivate()) return;
  seen.add(k);
  const body = JSON.stringify({ kind: "article", slug });
  try {
    if (navigator.sendBeacon?.("/api/count", new Blob([body], { type: "application/json" }))) return;
  } catch {
    /* fall through */
  }
  void fetch("/api/count", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
}

/** Once per tab per day for the same chapter and versions (re-renders and quick back-and-forth don't add up). */
export function countOnce(kind: "view" | "play", key: string, work: string, versions: string[]) {
  const k = `${new Date().toISOString().slice(0, 10)}|${kind}|${key}|${versions.join(",")}`;
  if (seen.has(k)) return;
  seen.add(k);
  count(kind, work, versions);
}

/** One visitor a day: the first page a browser opens each (UTC) day sends one "visit", nothing else (no ID, no cookie,
 *  just today's date kept in this browser so it isn't sent twice). Skylar's ask, Dec 12: "how many people a day". */
const VISIT_DAY = "va-visit-day";
export function countVisit(side: "scriptures" | "library") {
  if (typeof window === "undefined" || process.env.NODE_ENV !== "production" || isPrivate()) return;
  const day = new Date().toISOString().slice(0, 10);
  try {
    if (localStorage.getItem(VISIT_DAY) === day) return;
    localStorage.setItem(VISIT_DAY, day);
  } catch {
    return; // storage blocked: skip rather than count the same browser on every page
  }
  const body = JSON.stringify({ kind: "visit", side });
  try {
    if (navigator.sendBeacon?.("/api/count", new Blob([body], { type: "application/json" }))) return;
  } catch {
    /* fall through */
  }
  void fetch("/api/count", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
}
