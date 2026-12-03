import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { DirectoryPage, directoryMetadata } from "@/components/directory-page";

/** "All books": every shelf and book of Library Across as links (Verses Across has /scriptures). */
export const metadata: Metadata = SITE_SIDE === "library" ? directoryMetadata : {};

export default function Books() {
  if (SITE_SIDE !== "library") notFound();
  return <DirectoryPage />;
}
