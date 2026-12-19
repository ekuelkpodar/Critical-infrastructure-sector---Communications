import Link from "next/link";
import type { Metadata } from "next";
import { Badge, Callout, Card, CardTitle, SourceList } from "@atlas/ui";
import { SunburstChart } from "@/components/charts";
import { LinkCard } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { api } from "@/lib/api";
import { sourceLine } from "@/lib/series";

export const metadata: Metadata = { title: "Industry Ecosystem", description: "The structure of the communications sector: telecommunications, broadcasting and data processing industries, plus the equipment makers, builders, tower companies, data centers and platforms classified elsewhere." };

export default async function Ecosystem() {
  const d = await api<any>("/industries");
  const by = (parent: string | null) => d.industries.filter((i: any) => i.parent === parent);
  const roots = d.industries.filter((i: any) => i.parent === null && i.code.startsWith("51"));
  const tree = roots.map((g: any, n: number) => ({
    name: `${g.code} ${short(g.title)}`, slot: n, value: g.establishments ?? undefined,
    children: by(g.code).map((c: any) => ({ name: `${c.code} ${short(c.title)}`, value: c.establishments ?? undefined })).filter((c: any) => c.value),
  })).filter((g: any) => g.value);
  // A parent's value must equal the sum of its drawn children, or ECharts leaves a gap; let children define it when present.
  for (const g of tree) if (g.children.length) delete (g as any).value;
  return (
    <div className="space-y-6">
      <PageHeader title="Industry Ecosystem" crumbs={crumbsFor("/ecosystem")} badges={<><Badge tone="accent">NAICS 2017 and 2022</Badge><Badge>{d.industries.length} industry codes</Badge><Badge>{d.ecosystem.length} wider ecosystem categories</Badge></>}
        description="Telecommunications (NAICS 517), broadcasting and data processing (518) are the statistical core of the sector. The wider ecosystem also includes equipment manufacturers, network builders, tower companies, data centers, exchanges and platforms that official statistics classify under other codes." />
      <Callout title="The carrier industries are not the whole sector">{d.note}</Callout>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardTitle sub={`Inner ring: industry groups. Outer ring: industries with published counts. Sized by establishments, ${d.establishments_period}. Select a segment to zoom.`}>Communications industries by group</CardTitle>
          <SunburstChart title={`Communications industry structure by establishments, ${d.establishments_period}`} unit="establishments" height={430} data={tree} source={sourceLine(d.establishments_provenance)} />
          <p className="mt-2 text-xs text-muted">Only categories with a published national count are drawn; some detailed industries are not in the loaded extract.</p>
        </Card>
        <Card>
          <CardTitle sub="Core subsectors. Codes from NAICS 2017 (used by County Business Patterns) and NAICS 2022 (used by BLS) are listed separately." action={<Link className="link text-sm" href="/industries">Full taxonomy</Link>}>Core industries</CardTitle>
          <ul className="divide-y divide-line">
            {roots.map((g: any) => (
              <li key={g.code} className="py-2.5">
                <Link href={`/industries/${g.code}`} className="group flex items-baseline gap-3">
                  <span className="num w-12 shrink-0 font-mono text-sm text-muted">{g.code}</span>
                  <span className="min-w-0 flex-1"><span className="font-medium group-hover:text-accent">{g.title}</span>{g.system && <span className="ml-2 text-xs text-muted">{g.system}</span>}<span className="line-clamp-2 block text-sm text-muted">{g.description}</span></span>
                  <span className="num shrink-0 text-sm text-muted">{g.establishments != null ? g.establishments.toLocaleString() : "—"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <section aria-labelledby="wider">
        <h2 id="wider" className="text-lg font-semibold">The wider communications ecosystem</h2>
        <p className="mb-3 mt-1 max-w-[80ch] text-sm text-muted">Categories that build, equip, host or depend on communications networks but are counted under other NAICS codes. Each profile lists the codes it is cross-referenced to.</p>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {d.ecosystem.map((e: any) => (
            <li key={e.slug}><LinkCard href={e.route} title={e.name} meta={e.crosswalk.slice(0, 4).map((c: any) => <Badge key={c.code} title={c.title}>NAICS {c.code}</Badge>)}>{e.summary}</LinkCard></li>
          ))}
        </ul>
      </section>
      <Card><SourceList sources={d.sources} /></Card>
    </div>
  );
}
const short = (t: string) => t.replace(/ \(except Satellite\)/, "").replace(/, and /g, " and ").replace(/^(.{34}).+$/, "$1…");
