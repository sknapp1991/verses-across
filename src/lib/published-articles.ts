"use client";
/**
 * The published article summaries for the new landing pages (hub 3f0f602e), fetched once from
 * public/articles/index.json, so the server page doesn't send them a second time. null while loading.
 */
import { useEffect, useState } from "react";
import type { ArticleSummary } from "./articles";

let all: Promise<ArticleSummary[]> | null = null;
const load = () =>
  (all ??= fetch("/articles/index.json")
    .then((r) => (r.ok ? (r.json() as Promise<ArticleSummary[]>) : []))
    .catch(() => []));

/** Every listed summary (published and in review); filter by status where needed. */
export function useArticleIndex(): ArticleSummary[] | null {
  const [list, setList] = useState<ArticleSummary[] | null>(null);
  useEffect(() => {
    let live = true;
    void load().then((l) => live && setList(l));
    return () => {
      live = false;
    };
  }, []);
  return list;
}
