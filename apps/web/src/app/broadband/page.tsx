import type { Metadata } from "next";
import Link from "next/link";
import type { Kpi } from "@atlas/types";
import { Badge, Callout, Card, CardTitle, StatCard } from "@atlas/ui";
import { BarChart, LineChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { api } from "@/lib/api";
import { getObs, sourceLine } from "@/lib/series";

export const metadata: Metadata = { title: "Broadband Intelligence", description: "How U.S. households connect to the Internet (Census ACS) and where fixed broadband was available (FCC Form 477), shown side by side but never merged." };

const ADOPTION: [string, string][] = [["share-households-broadband", "Broadband of any type"], ["share-households-fixed-broadband", "Cable, fiber or DSL"],
  ["share-households-cellular-only", "Cellular data only"], ["share-households-satellite", "Satellite"], ["share-households-no-internet", "No Internet access"]];
const TIERS: [string, string][] = [["share-population-fixed-25-3", "25/3 Mbps"], ["share-population-fixed-100-10", "100/10 Mbps"], ["share-population-fixed-1000-100", "1000/100 Mbps"]];

export default async function Broadband() {
  const [o, acs, f477, states] = await Promise.all([
    api<{ kpis: Kpi[] }>("/overview"),
    getObs("dataset=acs-internet-subscriptions&region=US&limit=5000"),
    getObs("dataset=fcc-form477-availability&region=US&limit=5000"),
    getObs("dataset=acs-internet-subscriptions&metric=share-households-no-internet&level=state&limit=5000"),
  ]);
  const kpis = o.kpis.filter((k) => k.group === "Broadband adoption" || k.group === "Broadband availability");
  const acsSrc = sourceLine(acs.provenance["acs-internet-subscriptions"]);
  const fSrc = sourceLine(f477.provenance["fcc-form477-availability"]);
  const years = Array.from(new Set(acs.rows.map((r) => r.period))).sort();
  const latest = years[years.length - 1];
  const stateRows = states.rows.filter((r) => r.period === latest && r.value !== null).sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const tierVals = TIERS.map(([m]) => f477.rows.find((r) => r.metric === m)?.value ?? null);
  return (
    <article className="space-y-6">
      <PageHeader title="Broadband Intelligence" crumbs={crumbsFor("/broadband")}
        badges={<><Badge tone="accent">Census ACS {years[0]}–{latest}</Badge><Badge>FCC Form 477 (June 2021)</Badge><Badge>State is the finest geography</Badge></>}
        description="Two different questions, answered by two different programs: do households subscribe to the Internet (adoption, from the Census Bureau's American Community Survey), and could a provider serve them (availability, from the FCC). The Atlas shows both, labelled, and never combines them into one number." />
      {kpis.length === 0 ? <Card><p className="text-sm text-muted">The broadband snapshots are not loaded in this database. Run <code>atlas seed</code> or <code>atlas ingest acs</code> and <code>atlas ingest form477</code>.</p></Card> :
        <section aria-label="Headline figures" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{kpis.map((k) => <StatCard key={k.id} kpi={k} />)}</section>}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardTitle sub="Share of U.S. households, ACS 1-year estimates (derived by the Atlas from table B28002). Categories overlap: a household can have several types of subscription.">How households connect</CardTitle>
          <LineChart title="Household Internet subscription types, United States" unit="percent" zeroBased source={acsSrc}
            series={ADOPTION.map(([m, name], i) => ({ name, slot: i, data: years.map((y) => [y, acs.rows.find((r) => r.metric === m && r.period === y)?.value ?? null] as [string, number | null]) }))} />
        </Card>
        <Card>
          <CardTitle sub="Share of U.S. population in census blocks where at least one terrestrial fixed provider reported service at each speed, June 2021. Satellite excluded.">Where fixed broadband was available (2021)</CardTitle>
          <BarChart title="Population with fixed terrestrial broadband available by speed tier, United States, June 2021" unit="percent" labels categories={TIERS.map(([, n]) => n)} series={[{ name: "Share of population", data: tierVals }]} source={fSrc} />
          <p className="mt-2 text-xs text-muted">Form 477 counted a whole block as served if any location in it could be served, so these shares overstate availability. The FCC replaced it with the location-level Broadband Data Collection in 2022; that dataset is not yet loaded (see <Link className="link" href="/data">Data and methodology</Link>).</p>
        </Card>
      </div>
      {stateRows.length > 0 && (
        <Card>
          <CardTitle sub={`Share of households with no Internet access, ${latest}. Sample estimates: neighbouring states often differ by less than their margins of error.`}>Households with no Internet access, by state</CardTitle>
          <BarChart title={`Households with no Internet access by state, ${latest}`} unit="percent" horizontal source={acsSrc}
            categories={stateRows.map((r) => r.region_name)} series={[{ name: `No Internet access ${latest}`, data: stateRows.map((r) => r.value) }]} links={stateRows.map((r) => `/atlas?metric=share-households-no-internet&entity=acs:no-internet&state=${r.region}`)} />
        </Card>
      )}
      <Callout title="Adoption is not availability">A household may have service available and choose not to subscribe (cost, devices, digital skills), or subscribe to cellular data where wired service is unavailable. Comparing the two series helps frame the digital-divide question; it does not measure any single cause. Read more in the course <Link className="link" href="/academy/broadband-and-the-digital-divide">Broadband and the digital divide</Link>.</Callout>
      <Card>
        <h2 className="text-base font-semibold">Keep exploring</h2>
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {[["/atlas?metric=share-households-broadband", "Adoption on the map"], ["/availability", "Availability by state"], ["/statistics", "Every adoption indicator"], ["/regulations/bead-program", "The BEAD program"], ["/segments/wireline", "Wireline segment"], ["/segments/wireless", "Wireless segment"]].map(([h, t]) => <li key={h}><Link href={h} className="rounded-full border border-line px-3 py-1 hover:border-accent">{t}</Link></li>)}
        </ul>
      </Card>
    </article>
  );
}
