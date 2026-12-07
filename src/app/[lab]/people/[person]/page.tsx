import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { PRIVATE_LAB_SEGMENT } from "@/lib/private-lab";
import { PEOPLE } from "@/lib/people-data";
import { FounderGate } from "@/components/founder-gate";

/**
 * One person's profile in People in the articles (hub b81ba4ff; src/app/[lab]/page.tsx explains the address and the
 * gate). The server only lists the slugs; the profile itself loads after the founder check (people-view.tsx).
 */
export const metadata: Metadata = {
  title: "Private",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export function generateStaticParams() {
  return PEOPLE.map((p) => ({ lab: PRIVATE_LAB_SEGMENT, person: p.slug }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ lab: string; person: string }> };

export default async function Page({ params }: Props) {
  const { lab, person } = await params;
  if (SITE_SIDE !== "scriptures" || lab !== PRIVATE_LAB_SEGMENT || !PEOPLE.some((p) => p.slug === person)) notFound();
  return <FounderGate page="person" slug={person} />;
}
