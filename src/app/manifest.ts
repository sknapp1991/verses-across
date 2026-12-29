import type { MetadataRoute } from "next";
import { SITE_NAME, SITE_SIDE } from "@/lib/site";

const SHORTCUT_ICON = [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }];

/** "Add to Home Screen" / install, and the Android app (a Trusted Web Activity of this site). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE_NAME,
    short_name: SITE_NAME,
    description:
      SITE_SIDE === "library"
        ? "Read the classics free: novels, poetry, drama, children's books, Freethought and Psychology, mostly from Project Gutenberg. Read-aloud, word help, notes. Free, no ads."
        : "Read the world's scriptures side by side, in many languages: the Bible, Quran, Torah, Gita, Dhammapada and more. Audio read-aloud, word study, cross references. Free, no ads.",
    lang: "en",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#fbfaf7",
    theme_color: SITE_SIDE === "library" ? "#1d4034" : "#1f3a5f", // each site's logo colour
    categories: ["books", "education", "reference"],
    prefer_related_applications: false,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts:
      SITE_SIDE === "library"
        ? [{ name: "Continue reading", url: "/", icons: SHORTCUT_ICON }]
        : [
            // Long-press shortcuts in the Android app (Play build 1.0.2). Today itself is still founder-only, so its
            // public stand-in is the verse of the day on Home.
            { name: "Verse of the day", short_name: "Today", description: "Today's verse", url: "/", icons: SHORTCUT_ICON },
            { name: "Read", short_name: "Read", description: "Open the reader", url: "/read", icons: SHORTCUT_ICON },
            { name: "Study paths", short_name: "Study", description: "Lessons at your own pace", url: "/study-paths", icons: SHORTCUT_ICON },
            { name: "Articles", short_name: "Articles", description: "Short, medium and long reads", url: "/articles", icons: SHORTCUT_ICON },
          ],
  };
}
