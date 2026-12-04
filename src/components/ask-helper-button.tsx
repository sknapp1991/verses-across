"use client";
import type { ReactNode } from "react";
import { openAi, useAiChat } from "@/lib/ai-chat";
import { usePrivate } from "@/lib/privacy";
import { usePathname } from "next/navigation";
import { askHref, notFoundPrompt } from "@/lib/helper-showcase";

/**
 * A quiet "ask the helper" button for a nudge in context (helper-showcase.ts): the menu's search with no matches,
 * Settings → About & help. Opens the helper with `prefill` in the box (or asked at once with `send`). Shows nothing
 * until the helper is known to be on, and nothing in Private mode.
 */
export function AskHelperButton({ prefill, send = false, before, className, children }: { prefill: string; send?: boolean; before?: () => void; className?: string; children: ReactNode }) {
  const { ready } = useAiChat();
  const privateMode = usePrivate();
  if (!ready || privateMode) return null;
  return (
    <button
      type="button"
      onClick={() => {
        before?.();
        openAi(prefill, { send });
      }}
      className={className}
    >
      {children}
    </button>
  );
}

/**
 * The not-found page's "Ask the helper to find it": that page has no helper window of its own, so this goes to Home
 * with the address they tried filled in (/read?ask=…; ai-button.tsx opens it). Nothing until the helper is known to be on.
 */
export function AskToFind({ className }: { className?: string }) {
  const { ready } = useAiChat();
  const privateMode = usePrivate();
  const pathname = usePathname();
  if (!ready || privateMode) return null;
  return (
    <a href={askHref(notFoundPrompt(pathname ?? ""))} rel="nofollow" className={className}>
      Ask the helper to find it
    </a>
  );
}
