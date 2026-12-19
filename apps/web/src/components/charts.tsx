"use client";
import { useRouter } from "next/navigation";
import { EChart, type ChartTable, type Series, type TreeNode, barOption, formatHz, lineOption, radarOption, sankeyOption, spectrumOption, sunburstOption, treemapOption, type SpectrumBandDatum } from "@atlas/visualizations";

type Common = { title: string; description?: string; source?: string; height?: number };

function lineTable(series: Series[], unit?: string): ChartTable {
  const cats = Array.from(new Set(series.flatMap((s) => s.data.map((d) => String(d[0]))))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const maps = series.map((s) => new Map(s.data.map((d) => [String(d[0]), d[1]])));
  return { columns: ["Period", ...series.map((s) => `${s.name}${unit ? ` (${unit})` : ""}`)], rows: cats.map((c) => [c, ...maps.map((m) => m.get(c) ?? null)]) };
}

export function LineChart({ series, unit, area, yName, xName, zeroBased, markX, ...c }: Common & { series: Series[]; unit?: string; area?: boolean; yName?: string; xName?: string; zeroBased?: boolean; markX?: { x: string | number; label: string }[] }) {
  return <EChart {...c} table={lineTable(series, unit)} deps={[series, unit]} option={(t) => lineOption(t, { series, unit, area, yName, xName, zeroBased, markX })} />;
}

export function BarChart({ categories, series, unit, horizontal, stacked, diverging, labels, yName, links, ...c }: Common & {
  categories: string[]; series: { name: string; data: (number | null)[]; slot?: number }[]; unit?: string; horizontal?: boolean; stacked?: boolean; diverging?: boolean; labels?: boolean; yName?: string; links?: (string | null)[];
}) {
  const router = useRouter();
  const table: ChartTable = { columns: ["Category", ...series.map((s) => `${s.name}${unit ? ` (${unit})` : ""}`)], rows: categories.map((cat, i) => [cat, ...series.map((s) => s.data[i])]) };
  return <EChart {...c} table={table} deps={[categories, series]} height={c.height ?? (horizontal ? Math.max(180, categories.length * 30 + 40) : 300)}
    onClick={links ? (p) => { const href = links[p.dataIndex]; if (href) router.push(href); } : undefined}
    option={(t) => barOption(t, { categories, series, unit, horizontal, stacked, diverging, labels, yName })} />;
}

export function TreemapChart({ data, unit, ...c }: Common & { data: (TreeNode & { href?: string })[]; unit?: string }) {
  const router = useRouter();
  return <EChart {...c} table={{ columns: ["Category", unit ?? "Value"], rows: data.map((d) => [d.name, d.value ?? null]) }} deps={[data]}
    onClick={(p) => { const href = p.data?.href; if (href) router.push(href); }} option={(t) => treemapOption(t, { data, unit })} />;
}

export function SunburstChart({ data, unit, ...c }: Common & { data: TreeNode[]; unit?: string }) {
  const rows: (string | number | null)[][] = [];
  const walk = (nodes: TreeNode[], path: string[]) => nodes.forEach((n) => { rows.push([[...path, n.name].join(" › "), n.value ?? null]); if (n.children) walk(n.children, [...path, n.name]); });
  walk(data, []);
  return <EChart {...c} table={{ columns: ["Category", unit ?? "Value"], rows }} deps={[data]} option={(t) => sunburstOption(t, { data, unit })} />;
}

export type SankeyNode = { name: string; label: string; depth?: number; slot: number };
export type SankeyLink = { source: string; target: string; value: number; label?: string; sourceLabel: string; targetLabel: string; dashed?: boolean };
export function SankeyChart({ nodes, links, onSelect, ...c }: Common & { nodes: SankeyNode[]; links: SankeyLink[]; onSelect?: (kind: "node" | "edge", id: string) => void }) {
  return <EChart {...c} deps={[nodes, links]} table={{ columns: ["From", "To", "What is exchanged"], rows: links.map((l) => [l.sourceLabel, l.targetLabel, l.label ?? ""]) }}
    onClick={(p) => onSelect?.(p.dataType === "edge" ? "edge" : "node", p.dataType === "edge" ? `${p.data.source}>${p.data.target}` : p.data.name)}
    option={(t) => sankeyOption(t, { nodes, links })} />;
}

export function RadarChart({ indicators, max, series, ...c }: Common & { indicators: string[]; max: number; series: { name: string; values: (number | null)[]; slot?: number }[] }) {
  return <EChart {...c} deps={[indicators, series]} table={{ columns: ["Domain", ...series.map((s) => s.name)], rows: indicators.map((d, i) => [d, ...series.map((s) => s.values[i])]) }}
    option={(t) => radarOption(t, { indicators, max, series })} />;
}

/** Frequency bands on a logarithmic axis; clicking a band opens its profile. */
export function SpectrumChart({ bands, compact, ...c }: Common & { bands: (SpectrumBandDatum & { href?: string })[]; compact?: boolean }) {
  const router = useRouter();
  return <EChart {...c} height={c.height ?? Math.max(260, bands.length * 22 + 90)} deps={[bands]}
    table={{ columns: ["Band", "Group", "Lower edge", "Upper edge"], rows: bands.map((b) => [b.name, b.group, formatHz(b.low), formatHz(b.high)]) }}
    onClick={(p) => { const href = bands.find((b) => b.name === p.data?.name)?.href; if (href) router.push(href); }}
    option={(t) => spectrumOption(t, { bands, compact })} />;
}
