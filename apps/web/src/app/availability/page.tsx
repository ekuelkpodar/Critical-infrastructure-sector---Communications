import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge, Callout, Card, CardTitle, Loading } from "@atlas/ui";
import { BarChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { StatExplorer } from "@/components/StatExplorer";
import { getObs, sourceLine } from "@/lib/series";

export const metadata: Metadata = { title: "Broadband Availability", description: "Where fixed terrestrial broadband was reported available at 25/3, 100/10 and gigabit speeds, by state, from the FCC's historical Form 477 data (June 2021)." };

export default async function Page() {
  const rows = (await getObs("dataset=fcc-form477-availability&metric=share-population-fixed-100-10&level=state&limit=5000"));
  const gig = await getObs("dataset=fcc-form477-availability&metric=share-population-fixed-1000-100&level=state&limit=5000");
  const st = rows.rows.filter((r) => r.value !== null).sort((a, b) => (a.value ?? 0) - (b.value ?? 0));
  const gmap = new Map(gig.rows.map((r) => [r.region, r.value]));
  const src = sourceLine(rows.provenance["fcc-form477-availability"]);
  return (
    <div className="space-y-6">
      <PageHeader title="Broadband Availability" crumbs={crumbsFor("/availability")} badges={<><Badge tone="caution">Historical: June 2021</Badge><Badge>FCC Form 477</Badge><Badge>Terrestrial fixed technologies</Badge></>}
        description="Whether a provider reported that it could serve an area — not whether people subscribe. Use this page with Broadband Intelligence, which shows household adoption from the Census Bureau." />
      <Callout tone="caution" title="Form 477 overstated availability and has been replaced">Providers reported service by census block, and a whole block counted as served if any location in it could be served. In 2022 the FCC replaced Form 477 with the location-level Broadband Data Collection (the National Broadband Map). That newer dataset is not yet loaded in the Atlas; these figures are kept because they are official, dated and reproducible, and they are labelled as historical everywhere.</Callout>
      {st.length === 0 ? <Card><p className="text-sm text-muted">The Form 477 snapshot is not loaded. Run <code>atlas ingest form477</code>.</p></Card> : (
        <Card>
          <CardTitle sub="Share of each state's population in blocks with at least one terrestrial fixed provider reporting the speed tier, June 2021. Lowest first.">Availability by state: 100/10 Mbps and gigabit</CardTitle>
          <BarChart title="Population with fixed terrestrial broadband available by state, June 2021" unit="percent" horizontal source={src}
            categories={st.map((r) => r.region_name)} series={[{ name: "100/10 Mbps", data: st.map((r) => r.value), slot: 0 }, { name: "1000/100 Mbps", data: st.map((r) => gmap.get(r.region) ?? null), slot: 1 }]}
            links={st.map((r) => `/atlas?metric=share-population-fixed-100-10&state=${r.region}`)} />
        </Card>
      )}
      <Card>
        <h2 className="text-base font-semibold">Why availability data matters for resilience</h2>
        <p className="mt-1 max-w-[80ch] text-sm text-muted">Places with a single provider or a single technology have less redundancy when a network fails, and broadband funding programs use availability maps to decide where to build. Related reading:</p>
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {[["/broadband", "Adoption versus availability"], ["/regulations/bead-program", "BEAD program"], ["/network-reliability/redundancy-and-diversity", "Redundancy and diversity"], ["/academy/broadband-and-the-digital-divide", "Course: broadband and the digital divide"]].map(([h, t]) => <li key={h}><Link href={h} className="rounded-full border border-line px-3 py-1 hover:border-accent">{t}</Link></li>)}
        </ul>
      </Card>
      <section aria-labelledby="explore"><h2 id="explore" className="mb-3 text-lg font-semibold">Explore every availability indicator</h2><Suspense fallback={<Loading />}><StatExplorer domains={["availability"]} defaultMetric="share-population-fixed-25-3" /></Suspense></section>
    </div>
  );
}
