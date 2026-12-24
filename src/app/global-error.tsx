"use client";
/**
 * Shown when the root layout itself crashes (error.tsx can't, it sits inside the layout). Like error.tsx, a crash
 * right after a deploy is usually an old page meeting the new build's code, so reload once if a newer build is live.
 */
import { useEffect } from "react";
import { reloadIfNewBuild } from "@/lib/new-build";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  useEffect(() => void reloadIfNewBuild(), []);
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f7f3ec", color: "#2b2620" }}>
        <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, margin: 0 }}>Something went wrong</h1>
          <p style={{ maxWidth: 380, margin: 0 }}>Sorry about that. Trying again usually fixes it.</p>
          <button type="button" onClick={() => (reset ? reset() : window.location.reload())} style={{ minHeight: 44, padding: "0 20px", borderRadius: 12, border: "1px solid #c9bfae", background: "#fff", fontSize: 16 }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
