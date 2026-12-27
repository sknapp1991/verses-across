/** /print/bundle: pick works or books, in order, for one PDF (the picker is src/components/print-bundle.tsx). */
import type { Metadata } from "next";
import { PrintBundle } from "@/components/print-bundle";
import { parseSelection } from "@/lib/print-book";

export const metadata: Metadata = { title: "Make a PDF bundle", robots: { index: false, follow: false } };

export default async function BundlePage({ searchParams }: { searchParams: Promise<{ p?: string | string[]; w?: string | string[] }> }) {
  const { p, w } = await searchParams;
  return <PrintBundle initial={(typeof p === "string" ? parseSelection(p) : null) ?? []} work={typeof w === "string" ? w : undefined} />;
}
