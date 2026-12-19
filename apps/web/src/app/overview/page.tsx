import Link from "next/link";
import type { Metadata } from "next";
import type { Kpi, Observation } from "@atlas/types";
import { Badge, Callout, Card, CardTitle, NotAvailableCard, SourceList, StatCard, formatValue } from "@atlas/ui";
import { BarChart, LineChart, TreemapChart } from "@/components/charts";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { Tour } from "@/components/Tour";
import { api } from "@/lib/api";
import { getObs, sourceLine, toSeries } from "@/lib/series";

export const metadata: Metadata = { title: "National Overview", description: "Executive dashboard for the U.S. communications sector: industry size, employment and prices, household broadband adoption, broadband availability and consumer complaints, each with its source." };

const GROUPS = ["Economy", "Broadband adoption", "Broadband availability", "Consumers"];
const SHORT: Record<string, string> = { "naics:515": "Broadcasting (NAICS 2017)", "naics:516": "Broadcasting and content providers (NAICS 2022)", "naics:517": "Telecommunications", "naics:518": "Data processing, hosting and related services",
  "naics:5151": "Radio and television broadcasting", "naics:5152": "Cable and other subscription programming", "naics:5173": "Wired and wireless carriers", "naics:5174": "Satellite telecommunications", "naics:5179": "Other telecommunications",
  "naics:517311": "Wired carriers", "naics:517312": "Wireless carriers (except satellite)", "naics:518210": "Data processing and hosting" };
const ADOPTION: [string, string][] = [["share-households-broadband", "Broadband of any type"], ["share-households-fixed-broadband", "Cable, fiber or DSL"], ["share-households-cellular-only", "Cellular data only"], ["share-households-no-internet", "No Internet access"]];

export default async function Overview() {
  const [o, ind, ppi, ces, cbp, acs, compl] = await Promise.all([
    api<{ sector: any; kpis: Kpi[]; comparison: Observation[]; not_available: { label: string; reason: string }[]; coverage: any; datasets: any[] }>("/overview"),
    api<{ industries: any[]; establishments_period: string; establishments_provenance: any }>("/industries"),
    getObs("metric=producer-price-index&region=US&limit=5000"),
    getObs("metric=employment&region=US&dataset=bls-communications-series&limit=5000"),
    getObs("metric=employment&region=US&dataset=census-cbp-communications&limit=5000"),
    getObs("dataset=acs-internet-subscriptions&region=US&limit=5000"),
    getObs("dataset=fcc-consumer-complaints&region=US&entity=complaints:all&limit=500"),
  ]);
  const groups = ind.industries.filter((i) => i.level === 4 && i.establishments != null);
  const ppiSeries = toSeries(ppi.rows, "entity_key", SHORT, ["naics:517", "naics:517311", "naics:517312", "naics:518210"]);
  const cesSeries = toSeries(ces.rows, "entity_key", SHORT, ["naics:517", "naics:516", "naics:518"]);
  const cbpSeries = toSeries(cbp.rows, "entity_key", SHORT, ["naics:517", "naics:515", "naics:518"]);
  const years = Array.from(new Set(acs.rows.map((r) => r.period))).sort();
  const adoption = ADOPTION.map(([m, name], i) => ({ name, slot: i, data: years.map((y) => [y, acs.rows.find((r) => r.metric === m && r.period === y)?.value ?? null] as [string, number | null]) }));

  return (
    <div className="space-y-6">
      <PageHeader title="National Overview" crumbs={crumbsFor("/overview")}
        description={<>The U.S. communications sector at a glance. Every figure is a dated observation from a named public source; open <em>Definition and source</em> on any card to see how it was measured and what it does not cover.</>}
        badges={<><Badge tone="accent">Public statistics</Badge><Badge>{o.coverage.observations.toLocaleString()} observations · {o.coverage.first_year}–{o.coverage.last_year}</Badge><Badge>{o.coverage.datasets_loaded} of {o.coverage.datasets_registered} registered datasets loaded</Badge></>} />
      <Tour />

      <Card id="tour-sector">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-base font-semibold">What is the Communications Sector?</h2>
            <p className="mt-1 max-w-[80ch] text-[0.95rem]">{o.sector.description}</p>
            <p className="mt-2 text-sm text-muted">Sector Risk Management Agency: {o.sector.srma}</p>
          </div>
          <dl className="grid grid-cols-3 gap-4 self-start text-center lg:w-96">
            {[[o.coverage.industry_categories, "NAICS categories"], [o.coverage.spectrum_bands_profiled, "spectrum bands"], [o.coverage.best_practices?.toLocaleString(), "CSRIC best practices"]].map(([v, l]) => (
              <div key={l as string} className="rounded-md bg-surface-2 px-2 py-3"><dd className="num text-xl font-semibold">{v ?? "—"}</dd><dt className="text-xs text-muted">{l}</dt></div>
            ))}
          </dl>
        </div>
      </Card>

      {GROUPS.map((g) => {
        const ks = o.kpis.filter((k) => k.group === g);
        if (!ks.length) return null;
        return (
          <section key={g} aria-labelledby={`g-${g}`} id={g === "Economy" ? "tour-kpis" : undefined}>
            <h2 id={`g-${g}`} className="mb-2 text-lg font-semibold">{g}</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{ks.map((k) => <StatCard key={k.id} kpi={k} />)}</div>
          </section>
        );
      })}

      <Callout tone="caution" title="Two employment counts, two programs">
        County Business Patterns (mid-March payroll records, NAICS 2017 codes) and the BLS Current Employment Statistics survey (monthly estimates, NAICS 2022 codes) both measure telecommunications employment but differ in method and industry definitions, so their figures do not match. The Atlas shows both, labelled, and never mixes them in one series. Likewise, household broadband adoption (Census) and broadband availability (FCC) answer different questions and are kept apart.
      </Callout>

      <div className="grid gap-5 xl:grid-cols-2" id="tour-charts">
        <Card>
          <CardTitle sub={`Establishments with paid employees by industry group, ${ind.establishments_period} (County Business Patterns). Select a tile to open the industry.`}>Where the establishments are, by industry group</CardTitle>
          <TreemapChart title={`Communications establishments by industry group, ${ind.establishments_period}`} unit="establishments" height={300}
            data={groups.map((i, n) => ({ name: SHORT[`naics:${i.code}`] ?? i.title, value: i.establishments, slot: n, href: `/industries/${i.code}` }))} source={sourceLine(ind.establishments_provenance)} />
        </Card>
        <Card>
          <CardTitle sub="Share of U.S. households, American Community Survey 1-year estimates" action={<Link className="link text-sm" href="/broadband">Broadband Intelligence</Link>}>How households connect</CardTitle>
          <LineChart title="Household Internet subscription types, United States" unit="percent" zeroBased series={adoption} source={sourceLine(acs.provenance["acs-internet-subscriptions"])} />
        </Card>
        <Card>
          <CardTitle sub="Paid employees in the pay period including March 12 (County Business Patterns, annual)">Employment by industry, mid-March</CardTitle>
          <LineChart title="Employment in communications industries, County Business Patterns" unit="employees" zeroBased series={cbpSeries} source={sourceLine(cbp.provenance["census-cbp-communications"])} />
        </Card>
        {cesSeries.length > 0 ? (
          <Card>
            <CardTitle sub="All employees, monthly estimate, not seasonally adjusted (Current Employment Statistics, NAICS 2022)">Employment by industry, monthly</CardTitle>
            <LineChart title="Employment in communications industries, Current Employment Statistics" unit="employees" series={cesSeries} source={sourceLine(ces.provenance["bls-communications-series"])} />
          </Card>
        ) : null}
        {ppiSeries.length > 0 ? (
          <Card>
            <CardTitle sub="Producer Price Index by industry (index, not seasonally adjusted). Prices received by providers, not volumes." action={<Link className="link text-sm" href="/economy">Economic Intelligence</Link>}>Producer prices since 2017</CardTitle>
            <LineChart title="Producer price index for communications industries" unit="index" series={ppiSeries} source={sourceLine(ppi.provenance["bls-communications-series"])} />
          </Card>
        ) : null}
        <Card>
          <CardTitle sub="Informal complaints received by the FCC each year, all issue types. Allegations, not verified findings." action={<Link className="link text-sm" href="/consumer">Consumer Intelligence</Link>}>Consumer complaints to the FCC</CardTitle>
          <BarChart title="FCC informal consumer complaints per year, United States" unit="complaints" categories={compl.rows.map((r) => r.period)} series={[{ name: "Complaints", data: compl.rows.map((r) => r.value) }]} source={sourceLine(compl.provenance["fcc-consumer-complaints"])} />
        </Card>
      </div>

      <section aria-labelledby="na">
        <h2 id="na" className="mb-1 text-lg font-semibold">Not yet available</h2>
        <p className="mb-3 text-sm text-muted">These indicators are part of the dashboard design but have no verified data loaded. They are shown as missing, never as zero.</p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{o.not_available.map((n) => <NotAvailableCard key={n.label} label={n.label} reason={n.reason} />)}</div>
      </section>

      <Card>
        <CardTitle sub="Which datasets feed this dashboard" action={<Link className="link text-sm" href="/data">Data and methodology</Link>}>Data coverage</CardTitle>
        <ul className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {o.datasets.map((d) => (
            <li key={d.slug} className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line/60 py-1">
              <span className="min-w-0 truncate">{d.name}</span>
              {d.loaded ? <Badge tone="positive">{formatValue(d.row_count, undefined, { compact: false })} rows · {d.retrieved_at}</Badge> : <Badge tone="caution">Not loaded</Badge>}
            </li>
          ))}
        </ul>
        <div className="mt-4"><SourceList sources={o.sector.sources} title="Sector definition sources" /></div>
      </Card>
    </div>
  );
}
