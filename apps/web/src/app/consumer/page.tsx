import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge, Callout, Card, CardTitle, Loading } from "@atlas/ui";
import { BarChart, LineChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { StatExplorer } from "@/components/StatExplorer";
import { getObs, sourceLine } from "@/lib/series";

export const metadata: Metadata = { title: "Consumer Intelligence", description: "What consumers experience: informal complaints to the FCC by issue type and consumer price indexes for telephone, wireless, Internet and video services." };

const KINDS: [string, string][] = [["complaints:phone", "Phone"], ["complaints:internet", "Internet"], ["complaints:tv", "TV"], ["complaints:radio", "Radio"], ["complaints:emergency", "Emergency"], ["complaints:accessibility", "Accessibility"]];
const CPI: [string, string][] = [["cpi:wireless-telephone-services", "Wireless telephone services"], ["cpi:residential-telephone-services", "Residential telephone services"], ["cpi:internet-services", "Internet services"], ["cpi:cable-satellite-tv", "Cable, satellite and live streaming TV"], ["cpi:telephone-services", "Telephone services (all)"]];

export default async function Page() {
  const [c, cpi] = await Promise.all([getObs("dataset=fcc-consumer-complaints&region=US&limit=5000"), getObs("metric=consumer-price-index&region=US&limit=5000")]);
  const years = Array.from(new Set(c.rows.map((r) => r.period))).sort();
  const latest = years[years.length - 1];
  const src = sourceLine(c.provenance["fcc-consumer-complaints"]);
  const at = (k: string, y: string) => c.rows.find((r) => r.entity_key === k && r.period === y)?.value ?? null;
  const cpiSeries = CPI.map(([k, name], i) => ({ name, slot: i, data: cpi.rows.filter((r) => r.entity_key === k).map((r) => [r.period, r.value] as [string, number | null]) })).filter((s) => s.data.length);
  return (
    <div className="space-y-6">
      <PageHeader title="Consumer Intelligence" crumbs={crumbsFor("/consumer")} badges={<><Badge tone="accent">FCC informal complaints {years[0]}–{latest}</Badge><Badge>BLS consumer price indexes</Badge></>}
        description="How the sector looks from the consumer side: what people complain to the FCC about, and how the prices they pay for communications services have moved." />
      <Callout tone="caution" title="Complaints are allegations, not verified findings">The FCC publishes informal consumer complaints as filed. A complaint is not proof of a violation, counts depend on awareness and ease of filing, and most Phone complaints concern unwanted and robocalls rather than service quality. The Atlas adds complaints up by state, issue type and year on the FCC&apos;s server and never downloads individual complaints. State cells below the platform&apos;s minimum size are suppressed.</Callout>
      {years.length === 0 ? <Card><p className="text-sm text-muted">The complaints snapshot is not loaded. Run <code>atlas ingest complaints</code> and approve it in the review queue.</p></Card> : (
        <div className="grid gap-5 xl:grid-cols-2">
          <Card>
            <CardTitle sub="Informal complaints received by the FCC each calendar year, by issue type, United States">Complaints by issue type</CardTitle>
            <BarChart title="FCC informal consumer complaints by issue type and year" unit="complaints" stacked categories={years} source={src}
              series={KINDS.map(([k, name], i) => ({ name, slot: i, data: years.map((y) => at(k, y)) }))} />
          </Card>
          <Card>
            <CardTitle sub={`${latest}, complaints. Select a bar to see the state map for that issue type.`}>Which issues people raise</CardTitle>
            <BarChart title={`FCC informal consumer complaints by issue type, ${latest}`} unit="complaints" horizontal labels source={src}
              categories={KINDS.map(([, n]) => n)} series={[{ name: `Complaints ${latest}`, data: KINDS.map(([k]) => at(k, latest)) }]}
              links={KINDS.map(([k]) => `/atlas?metric=consumer-complaints&entity=${encodeURIComponent(k)}`)} />
          </Card>
        </div>
      )}
      {cpiSeries.length > 0 ? (
        <Card>
          <CardTitle sub="Consumer Price Index for All Urban Consumers, U.S. city average, not seasonally adjusted. Each series has its own base period, so compare the direction of change, not the levels.">Consumer prices for communications services</CardTitle>
          <LineChart title="Consumer price indexes for communications services" unit="index" series={cpiSeries} source={sourceLine(cpi.provenance["bls-communications-series"])} />
          <p className="mt-2 text-xs text-muted">BLS adjusts these indexes for changes in quality (for example faster speeds or more data at the same price), which is one reason some fall over time.</p>
        </Card>
      ) : <Card><p className="text-sm text-muted">Consumer price indexes are not loaded. Run <code>atlas ingest bls</code>; the result waits in the review queue.</p></Card>}
      <Card>
        <h2 className="text-base font-semibold">Related reading</h2>
        <ul className="mt-2 flex flex-wrap gap-2 text-sm">
          {[["/cyber/robocalls-and-caller-id-spoofing", "Robocalls and caller ID spoofing"], ["/cyber-defense/stir-shaken-call-authentication", "STIR/SHAKEN call authentication"], ["/cyber/sim-swapping-and-account-takeover", "SIM swapping and account takeover"], ["/regulations/stir-shaken-traced-act", "The TRACED Act"], ["/broadband", "Broadband adoption"]].map(([h, t]) => <li key={h}><Link href={h} className="rounded-full border border-line px-3 py-1 hover:border-accent">{t}</Link></li>)}
        </ul>
      </Card>
      <section aria-labelledby="explore"><h2 id="explore" className="mb-3 text-lg font-semibold">Explore every consumer indicator</h2><Suspense fallback={<Loading />}><StatExplorer domains={["consumer"]} defaultMetric="consumer-complaints" /></Suspense></section>
    </div>
  );
}
