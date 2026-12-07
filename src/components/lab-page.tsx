"use client";
import { Suspense, type ReactNode } from "react";
import { AiWindow } from "./ai-window";

/**
 * A Study lab page with Ask AI (Echoes, Aleph · Alpha · Alif, Word journeys, and the private lab's Translation lab;
 * my brother, hub 65500de8): the page's scrolling <main> and the helper's window side by side in one row, the way the
 * reader's app shell does it (app-shell.tsx). Floating, the window is fixed and takes no room; docked at the right
 * (desktop, ai-dock.ts), it is the row's last column, full height, and the tool narrows beside it, never under it.
 * The window is always rendered here, so docking and floating never remount it (one conversation, ai-chat.ts).
 * No side panels or Library list on these pages: the helper's width is worked out against the page alone, keeping the
 * tool at least READING_MIN_W (dock-layout.ts).
 */
export function LabPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-app">
      <main className="h-full min-w-0 flex-1 overflow-y-auto bg-paper">{children}</main>
      {/* (in Suspense, as the pages had it) */}
      <Suspense fallback={null}>
        <AiWindow dockable="page" />
      </Suspense>
    </div>
  );
}
