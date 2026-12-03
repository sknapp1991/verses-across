import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { DirectoryPage, directoryMetadata } from "@/components/directory-page";

/** "All scriptures": every tradition and book of Verses Across as links (Library Across has /books). */
export const metadata: Metadata = SITE_SIDE === "scriptures" ? directoryMetadata : {};

export default function Scriptures() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <DirectoryPage />;
}
