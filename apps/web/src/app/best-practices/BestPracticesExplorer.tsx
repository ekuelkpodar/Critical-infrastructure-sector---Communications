"use client";
import Link from "next/link";
import { Badge, Button, Card, ErrorState, Loading, Select, SourceList, cx, inputClass } from "@atlas/ui";
import { useApi } from "@/lib/client";
import { useUrlState } from "@/lib/urlstate";

type Facet = { name: string; count: number };
type Item = { number: string; slug: string; title: string; description: string; retired: boolean; network_types: string[]; industry_roles: string[]; keywords: string[]; route: string };
type Resp = { count: number; total: number; retired: number; facets: { network_types: Facet[]; industry_roles: Facet[]; keywords: Facet[] }; items: Item[]; retrieved_at: string | null; sources: any[]; note: string };

const PAGE = 40;

export function BestPracticesExplorer() {
  const [s, set] = useUrlState({ q: "", network_type: "", role: "", keyword: "", retired: "", page: "1" });
  const page = Math.max(1, Number(s.page) || 1);
  const qs = new URLSearchParams({ limit: String(PAGE), offset: String((page - 1) * PAGE) });
  for (const k of ["q", "network_type", "role", "keyword"] as const) if (s[k]) qs.set(k, s[k]);
  if (s.retired === "1") qs.set("include_retired", "true");
  const r = useApi<Resp>(`/best-practices?${qs.toString()}`);
  const d = r.data;
  const pages = d ? Math.max(1, Math.ceil(d.count / PAGE)) : 1;
  const opts = (f: Facet[] | undefined, all: string) => [{ value: "", label: all }, ...(f ?? []).map((x) => ({ value: x.name, label: `${x.name} (${x.count})` }))];
  return (
    <div className="space-y-4">
      <Card>
        <form className="grid gap-3 md:grid-cols-2 xl:grid-cols-5" role="search" onSubmit={(e) => { e.preventDefault(); const v = (e.currentTarget.elements.namedItem("q") as HTMLInputElement).value; set({ q: v, page: "1" }); }}>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted xl:col-span-2">Search text or number
            <span className="flex gap-2"><input name="q" defaultValue={s.q} key={s.q} className={inputClass} placeholder="for example: backup power, BGP, 911" /><Button type="submit" size="sm">Search</Button></span></label>
          <Select label="Network type" value={s.network_type} onChange={(v) => set({ network_type: v, page: "1" })} options={opts(d?.facets.network_types, "All network types")} />
          <Select label="Industry role" value={s.role} onChange={(v) => set({ role: v, page: "1" })} options={opts(d?.facets.industry_roles, "All industry roles")} />
          <Select label="Keyword" value={s.keyword} onChange={(v) => set({ keyword: v, page: "1" })} options={opts(d?.facets.keywords, "All keywords")} />
          <label className="flex items-center gap-2 text-sm xl:col-span-5"><input type="checkbox" checked={s.retired === "1"} onChange={(e) => set({ retired: e.target.checked ? "1" : "", page: "1" })} /> Include practices the FCC dataset marks as retired</label>
        </form>
      </Card>
      {r.loading && <Loading label="Loading best practices" />}
      {r.error && <ErrorState message={r.error} onRetry={r.reload} />}
      {d && (
        <>
          <p className="text-sm text-muted" aria-live="polite">{d.count.toLocaleString()} of {d.total.toLocaleString()} practices ({d.retired} retired){d.retrieved_at ? ` · FCC dataset retrieved ${d.retrieved_at.slice(0, 10)}` : ""}</p>
          {d.items.length === 0 ? <Card><p className="text-sm text-muted">No practice matches these filters.</p></Card> : (
            <ul className="space-y-2">
              {d.items.map((p) => (
                <li key={p.number}><Card>
                  <div className="flex flex-wrap items-center gap-1.5"><Link className="font-mono text-sm font-semibold text-accent hover:underline" href={p.route}>{p.number}</Link>{p.retired && <Badge tone="caution">Retired</Badge>}
                    {p.network_types.map((n) => <Badge key={n}>{n}</Badge>)}</div>
                  <p className="mt-1 text-sm">{p.description}</p>
                  {p.keywords.length > 0 && <p className="mt-1 text-xs text-muted">{p.keywords.join(" · ")}</p>}
                </Card></li>
              ))}
            </ul>
          )}
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center gap-2">
              <Button size="sm" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>Previous</Button>
              <span className={cx("text-sm text-muted")}>Page {page} of {pages}</span>
              <Button size="sm" disabled={page >= pages} onClick={() => set({ page: String(page + 1) })}>Next</Button>
            </nav>
          )}
          <Card><SourceList sources={d.sources} /></Card>
        </>
      )}
    </div>
  );
}
