import { Card } from "@atlas/ui";

/* Conceptual teaching diagrams. They illustrate general network-reliability ideas and describe no real network. */
const T = "fill-[var(--fg)] text-[11px]";
const M = "fill-[var(--muted)] text-[10px]";

export function SwissCheese() {
  const slices = ["Diverse design", "Change control", "Monitoring", "Backup power", "Restoration"];
  return (
    <Card>
      <h3 className="font-semibold">Swiss cheese model</h3>
      <p className="mt-1 text-sm text-muted">Every protective layer has weaknesses (“holes”). A major outage usually needs holes in several layers to line up — a faulty change, a hidden shared dependency, slow detection — which is why operators rely on several independent layers and keep each one healthy.</p>
      <svg viewBox="0 0 560 210" role="img" aria-label="Swiss cheese model: five protective layers, each with holes; an outage happens only if holes align." className="mt-3 w-full">
        <line x1="10" y1="92" x2="550" y2="92" stroke="var(--danger)" strokeWidth="2" strokeDasharray="5 4" />
        <text x="10" y="80" className={M}>Fault</text><text x="490" y="80" className={M}>Outage</text>
        {slices.map((s, i) => {
          const x = 70 + i * 92;
          return (
            <g key={s}>
              <rect x={x} y="20" width="56" height="150" rx="8" fill={`var(--series-${[1, 3, 4, 7, 6][i]})`} opacity="0.85" />
              {[[18, 48, 9], [38, 92, 10], [20, 128, 8], [40, 150, 6]].map(([cx, cy, r], k) => <circle key={k} cx={x + cx + ((i * 7 + k * 5) % 9) - 4} cy={cy + (k === 1 ? 0 : ((i * 11) % 14) - 7)} r={r} fill="var(--surface)" />)}
              <text x={x + 28} y="190" textAnchor="middle" className={M}>{s}</text>
            </g>
          );
        })}
      </svg>
    </Card>
  );
}

export function RedundancyPatterns() {
  const node = (x: number, y: number, label: string, tone = 1) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r="11" fill={`var(--series-${tone})`} /><text x={x} y={y + 26} textAnchor="middle" className={M}>{label}</text></g>;
  return (
    <Card>
      <h3 className="font-semibold">Redundancy is not the same as diversity</h3>
      <p className="mt-1 text-sm text-muted">Two links protect a service only if they cannot fail together. Routes that share a conduit, a bridge crossing, a building or a power feed are redundant on a diagram but not in reality. Rings and dual homing give a second path; physical diversity makes sure it is independent.</p>
      <svg viewBox="0 0 560 200" role="img" aria-label="Three patterns: a single path with one point of failure, two paths sharing one conduit, and two physically diverse paths." className="mt-3 w-full">
        <text x="80" y="16" textAnchor="middle" className={T}>Single path</text>
        <line x1="30" y1="90" x2="130" y2="90" stroke="var(--line)" strokeWidth="3" />{node(30, 90, "Office", 1)}{node(130, 90, "Hub", 3)}
        <text x="80" y="160" textAnchor="middle" className={M}>One cut isolates the office</text>
        <text x="280" y="16" textAnchor="middle" className={T}>Two links, one conduit</text>
        <path d="M230 84 L330 84 M230 96 L330 96" stroke="var(--line)" strokeWidth="3" /><rect x="262" y="76" width="36" height="28" rx="5" fill="none" stroke="var(--danger)" strokeDasharray="4 3" />{node(230, 90, "Office", 1)}{node(330, 90, "Hub", 3)}
        <text x="280" y="160" textAnchor="middle" className={M}>Shared risk: both fail together</text>
        <text x="470" y="16" textAnchor="middle" className={T}>Physically diverse paths</text>
        <path d="M420 90 Q470 40 520 90 M420 90 Q470 140 520 90" fill="none" stroke="var(--positive)" strokeWidth="3" />{node(420, 90, "Office", 1)}{node(520, 90, "Hub", 3)}
        <text x="470" y="176" textAnchor="middle" className={M}>Separate routes, entrances and power</text>
      </svg>
    </Card>
  );
}

export function DefenseInDepthLayers() {
  const layers: [string, string][] = [["Mutual aid, roaming and deployable assets", "Recover"], ["Incident response and restoration plans", "Respond"], ["Network operations center monitoring", "Detect"], ["Backup power and environmental protection", "Protect"], ["Change management and staged rollout", "Protect"], ["Redundant, physically diverse design", "Protect"], ["Engineering standards and capacity planning", "Prevent"]];
  return (
    <Card>
      <h3 className="font-semibold">Layers of service protection</h3>
      <p className="mt-1 text-sm text-muted">Inner layers keep faults from becoming outages; outer layers shorten outages that still happen. Each layer counts only if it is independent of the others and regularly tested — a generator that has never run under load is not a layer.</p>
      <ol className="mt-3 space-y-1" aria-label="Service protection layers from the outermost to the innermost">
        {layers.map(([l, role], i) => (
          <li key={l} className="flex items-center justify-between gap-2 rounded-md border border-line bg-surface-2 px-3 py-1.5 text-sm" style={{ marginInline: `${i * 4}%`, borderLeft: `4px solid var(--series-${["Prevent", "Protect"].includes(role) ? 1 : 3})` }}>
            <span>{l}</span><span className="shrink-0 text-xs text-muted">{role}</span>
          </li>
        ))}
        <li className="rounded-md border border-danger bg-danger-soft px-3 py-1.5 text-center text-sm font-medium" style={{ marginInline: "28%" }}>Service to customers and 911</li>
      </ol>
    </Card>
  );
}

export function OutageLifecycle() {
  const steps: [string, string][] = [["Detect", "Alarms, monitoring, customer reports"], ["Escalate", "Severity, notify leaders and partners"], ["Restore", "Reroute, repair, deploy spares"], ["Report", "Regulatory outage reports where required"], ["Analyse", "Root cause and contributing factors"], ["Improve", "Track corrective actions to closure"]];
  return (
    <Card>
      <h3 className="font-semibold">The outage lifecycle</h3>
      <p className="mt-1 text-sm text-muted">Restoration ends the customer impact, but reliability improves only when the organisation reports, analyses and fixes the conditions that allowed the outage. In the United States many outages must be reported to the FCC under 47 CFR Part 4.</p>
      <ol className="mt-4 grid gap-2 sm:grid-cols-3" aria-label="Six-step cycle that returns to detection">
        {steps.map(([s, d], i) => (
          <li key={s} className="rounded-lg border-l-4 bg-surface-2 px-3 py-2" style={{ borderLeftColor: `var(--series-${(i % 4) + 1})` }}>
            <p className="text-sm font-semibold"><span className="mr-1 text-muted">{i + 1}.</span>{s}</p>
            <p className="text-xs text-muted">{d}</p>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-muted">Step 6 feeds back into step 1: corrective actions change what is monitored and how the next outage is detected.</p>
    </Card>
  );
}
