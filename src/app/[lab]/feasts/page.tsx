import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { PRIVATE_LAB_SEGMENT } from "@/lib/private-lab";
import { FounderGate } from "@/components/founder-gate";

/** Feasts and the sacred calendar in the private lab (my brother, Nov 30, hub 5b66eaa8; src/app/[lab]/page.tsx explains the address and the gate). */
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
  return <FounderGate page="feasts" />;
}
