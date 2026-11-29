import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { PRIVATE_LAB_SEGMENT } from "@/lib/private-lab";
import { FounderGate } from "@/components/founder-gate";

/**
 * The private lab's index (my brother, Nov 28: "my little hidden lab vs the public lab"). Its address is one random
 * segment (src/lib/private-lab.ts), the only one this route builds; every other address here is a 404. Never indexed,
 * not in the sitemap, linked from nowhere public, and only a device with a Founder badge sees anything (founder-gate.tsx).
 */
export const metadata: Metadata = {
  title: "Private",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export function generateStaticParams() {
  return [{ lab: PRIVATE_LAB_SEGMENT }];
}
export const dynamicParams = false;

type Props = { params: Promise<{ lab: string }> };

export default async function Page({ params }: Props) {
  const { lab } = await params;
  if (SITE_SIDE !== "scriptures" || lab !== PRIVATE_LAB_SEGMENT) notFound();
  return <FounderGate page="index" />;
}
