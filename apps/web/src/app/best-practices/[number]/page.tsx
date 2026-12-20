import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Callout, Card, DefinitionList, SourceList } from "@atlas/ui";
import { PageHeader } from "@/components/PageHeader";
import { apiOrNull } from "@/lib/api";

type P = { params: Promise<{ number: string }> };
type BP = { number: string; title: string; description: string; retired: boolean; network_types: string[]; industry_roles: string[]; keywords: string[]; details: { reference?: string | null; public_safety_and_disaster?: boolean }; last_verified: string | null; similar: { number: string; title: string; route: string }[]; sources: any[] };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = await apiOrNull<BP>(`/best-practices/${encodeURIComponent((await params).number)}`);
  return d ? { title: `CSRIC best practice ${d.number}`, description: d.title } : { title: "Best practice not found" };
}

export default async function Page({ params }: P) {
  const { number } = await params;
  const d = await apiOrNull<BP>(`/best-practices/${encodeURIComponent(number)}`);
  if (!d) notFound();
  return (
    <article className="space-y-5">
      <PageHeader title={`Best practice ${d.number}`} crumbs={[{ href: "/", label: "Home" }, { href: "/best-practices", label: "CSRIC Best Practices" }, { label: d.number }]}
        badges={<>{d.retired && <Badge tone="caution">Retired</Badge>}{d.details.public_safety_and_disaster && <Badge tone="accent">Public safety and disaster</Badge>}</>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card><h2 className="text-base font-semibold">Practice text</h2><p className="mt-2 max-w-[80ch] whitespace-pre-line">{d.description}</p>
            <p className="mt-3 text-xs text-muted">Reproduced verbatim from the FCC CSRIC best practices dataset. Voluntary; applicability is for each organisation to judge.</p></Card>
          {d.retired && <Callout tone="caution" title="Retired practice">The FCC dataset marks this practice as retired. It is kept for history and research, not as current guidance.</Callout>}
          {d.similar.length > 0 && <Card><h2 className="text-base font-semibold">Practices with shared keywords</h2><ul className="mt-2 space-y-1 text-sm">{d.similar.map((x) => <li key={x.number}><Link className="link font-mono" href={x.route}>{x.number}</Link> <span className="text-muted">{x.title}</span></li>)}</ul></Card>}
        </div>
        <aside className="space-y-4">
          <Card><DefinitionList items={[["Number", <span key="n" className="font-mono">{d.number}</span>], ["Network types", d.network_types.join(", ") || null], ["Industry roles", d.industry_roles.join(", ") || null], ["Keywords", d.keywords.join(", ") || null], ["Reference", d.details.reference ?? null], ["Retrieved", d.last_verified]]} /></Card>
          <Card><SourceList sources={d.sources} /></Card>
        </aside>
      </div>
    </article>
  );
}
