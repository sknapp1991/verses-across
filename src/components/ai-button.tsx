"use client";
import { minimizeAi, openAi, useAiChat } from "@/lib/ai-chat";
import { usePrivate } from "@/lib/privacy";
import { SparkIcon } from "./icons";

/**
 * Top-bar "Ask" button (Skylar, Dec 2: next to Search and Listen, in both modes, phones and computers): opens /
 * restores the helper. Phone: the icon with "Ask" under it, like the bar's other labelled buttons; computer: the icon
 * and "Ask". Hidden until a helper service is set up, and in Private mode. (data-helper-button: the helper's own
 * "highlight" points here, src/lib/helper-actions.ts.) Its own module (Dec 3), apart from the helper's window
 * (ai-window.tsx), which the app shell loads only after the first paint (app-shell.tsx, next/dynamic).
 */
export function AiButton() {
  const { ready, open, minimized, busy } = useAiChat();
  const privateMode = usePrivate();
  if (!ready || privateMode) return null; // Private mode: no helper
  const showing = open && !minimized;
  return (
    <button
      type="button"
      data-helper-button
      onClick={() => (showing ? minimizeAi() : openAi())}
      aria-label={showing ? "Minimize the helper" : "Ask the helper"}
      aria-pressed={showing}
      title="Ask the helper: about what you're reading, or where anything is in the app"
      className={`relative flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg hover:bg-raised hover:text-ink desk:h-11 desk:w-auto desk:flex-row desk:gap-1.5 desk:border desk:border-line desk:px-3 ${
        showing ? "bg-accent-soft text-accent" : open ? "text-accent desk:bg-raised" : "text-muted desk:bg-raised"
      }`}
    >
      <SparkIcon />
      <span aria-hidden className="text-[10px] font-medium leading-none desk:text-sm desk:font-normal">
        Ask
      </span>
      {open && minimized && (
        <span className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent ${busy ? "animate-pulse" : ""}`} aria-hidden />
      )}
    </button>
  );
}
