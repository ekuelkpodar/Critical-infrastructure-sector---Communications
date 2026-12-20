import type { Metadata } from "next";
import { Badge, Callout, Card, CardTitle } from "@atlas/ui";
import { ContentBrowser } from "@/components/ContentBrowser";
import { SpectrumChart } from "@/components/charts";
import { getList } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Spectrum Encyclopedia", description: "The radio spectrum that communications depends on: ITU bands, broadcasting, mobile broadband, satellite, unlicensed, navigation and public safety allocations, with how each supports critical infrastructure." };

export default async function Spectrum() {
  const list = await getList("spectrum_bands");
  const groups = Array.from(new Set(list.items.map((b) => b.category ?? "Other")));
  const bands = list.items.filter((b) => b.category !== "ITU band designation" && typeof b.low_hz === "number" && typeof b.high_hz === "number")
    .map((b) => ({ name: b.name, low: b.low_hz as number, high: b.high_hz as number, group: b.category ?? "Other", slot: Math.max(0, groups.indexOf(b.category ?? "Other")), href: b.route }));
  const itu = list.items.filter((b) => b.category === "ITU band designation" && typeof b.low_hz === "number")
    .map((b) => ({ name: b.itu_designation ? `${b.itu_designation}` : b.name, low: b.low_hz as number, high: b.high_hz as number, group: "ITU band designation", slot: 0, href: b.route }));
  return (
    <div className="space-y-6">
      <PageHeader title="Spectrum Encyclopedia" crumbs={crumbsFor("/spectrum")} badges={<><Badge>{list.count} bands</Badge><Badge tone="accent">Band edges from the ITU Radio Regulations and FCC/NTIA allocation tables</Badge></>}
        description="Every wireless service — broadcasting, cellular, Wi‑Fi, satellite, GPS and public safety radio — runs on a slice of the radio spectrum. Explore what each band is used for, how its signals behave and why it matters for critical infrastructure." />
      <Callout title="Educational scope">Band edges and service descriptions are summarised for learning. Allocations change through FCC and NTIA proceedings; the official U.S. Table of Frequency Allocations (47 CFR 2.106) is authoritative. The Atlas does not include licence holders, transmitter sites or coordinates.</Callout>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardTitle sub="Each bar spans a band's lower and upper edge on a logarithmic frequency axis. Select a band to open its profile.">Where services sit in the spectrum</CardTitle>
          <SpectrumChart title="Communications spectrum bands by frequency" bands={bands} source="ITU Radio Regulations; FCC and NTIA allocation tables (summarised by Applied Insight)" />
        </Card>
        <Card>
          <CardTitle sub="The ITU names each decade of frequency. Lower bands travel farther and penetrate buildings; higher bands carry more capacity over shorter distances.">ITU bands</CardTitle>
          <SpectrumChart title="ITU frequency band designations" compact bands={itu} source="ITU Radio Regulations, Article 2" />
        </Card>
      </div>
      <ContentBrowser items={list.items} noun="bands" metaKeys={[{ key: "itu_designation", label: "ITU", tone: "neutral" }, { key: "allocation_authority", tone: "neutral" }]} />
    </div>
  );
}
