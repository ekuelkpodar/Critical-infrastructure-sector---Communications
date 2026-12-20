import type { Metadata } from "next";
import { Callout } from "@atlas/ui";
import { Library } from "@/components/Library";
import { DefenseInDepthLayers, RedundancyPatterns, SwissCheese, OutageLifecycle } from "@/components/SafetyDiagrams";

export const metadata: Metadata = { title: "Network Reliability", description: "How communications networks are engineered and operated to stay up: redundancy and diversity, backup power, change management, outage reporting and learning from failures." };
export default function Page() {
  return <Library href="/network-reliability" table="safety_controls" title="Network Reliability" noun="topics"
    description="Network reliability engineering is the discipline of keeping communications services available through design, operations and learning. Start with four ideas, then explore each topic."
    notice={<Callout title="Prevention-focused">This module explains how outages are prevented and services restored. It contains no information on how to cause failures, and no real network topology.</Callout>}
    before={() => <section aria-label="Core concepts" className="grid gap-5 lg:grid-cols-2"><SwissCheese /><RedundancyPatterns /><DefenseInDepthLayers /><OutageLifecycle /></section>} />;
}
