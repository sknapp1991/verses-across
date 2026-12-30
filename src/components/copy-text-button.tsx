"use client";
/**
 * Copy a ready-made line (the credit in "Reuse this text", reuse-box.tsx). These pages have no toast, so the button
 * says "Copied" itself; where the clipboard is refused, the line is offered in a prompt to copy by hand.
 */
import { useState } from "react";

export function CopyTextButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [said, setSaid] = useState<string | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setSaid("Copied");
      setTimeout(() => setSaid(null), 2200);
    } catch {
      window.prompt("Copy this:", text);
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className={`inline-flex min-h-11 items-center rounded-lg border border-line bg-raised px-3 text-sm font-medium text-ink hover:border-faint ${className}`}
    >
      <span aria-live="polite">{said ?? label}</span>
    </button>
  );
}
