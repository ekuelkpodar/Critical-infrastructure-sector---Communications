import Link from "next/link";
import type { Metadata } from "next";
import type { ContentListItem } from "@atlas/types";
import { Callout, Card } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Network Technology", description: "How the access, transport, core, service and operations layers of communications networks fit together - an educational overview." };

const LAYERS: [string, string, string][] = [
  ["access", "Access", "The last link to homes, businesses and devices: fiber, copper, coaxial cable, cellular and Wi-Fi radio, fixed wireless, satellite, land mobile radio and broadcast transmitters."],
  ["transport", "Transport", "High-capacity links that carry aggregated traffic between sites, cities and continents: optical systems, submarine cables, microwave, MPLS and carrier Ethernet."],
  ["core", "Core and signaling", "The systems that set up calls and sessions, route traffic between networks and resolve names: mobile core, voice over IP, signaling, BGP, DNS, peering and timing."],
  ["services", "Services", "Public services built on the network, such as 911 call delivery and emergency alerting."],
  ["operations", "Operations and management", "The systems people use to plan, monitor, configure and power the network: OSS/BSS, monitoring tools, SDN and virtualisation, management protocols and site power."],
];
const COMPARE: [string, string, string][] = [
  ["What it carries", "Configuration, monitoring and administrative access", "Routing and signaling messages between network elements and between networks"],
  ["Why it matters", "Whoever controls it can change how the network behaves", "Errors or abuse can misdirect or disrupt traffic far beyond one network"],
  ["Typical protections", "Out-of-band access, multifactor authentication, least privilege, logging", "Route filtering, route origin validation, signaling firewalls, monitoring"],
  ["How changes are made", "Planned, peer-reviewed and tied to maintenance windows", "Policy changes reviewed and coordinated with peers and partners"],
];

export default function Page() {
  return <Library href="/technology" table="technologies" title="Network Technology" noun="technologies" filter={(i) => i.category !== "Emerging technologies"}
    description="How the access, transport, core, service and operations layers of communications networks fit together, from the connection to a home or phone to the systems that route traffic between networks."
    facets={[{ key: "category", label: "Category" }, { key: "layer", label: "Layer", values: LAYERS.map(([value, label]) => ({ value, label })) }]}
    notice={<Callout title="A teaching model, not a blueprint">Everything here is generic. The Atlas does not hold network diagrams, device configurations, addresses or connectivity information for any real network or facility.</Callout>}
    before={(items: ContentListItem[]) => (
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card>
          <h2 className="text-base font-semibold">How the layers fit together</h2>
          <p className="mt-1 text-sm text-muted">A simplified reference model. Real networks vary and some systems span layers; the point is the separation of roles.</p>
          <ol className="mt-3 space-y-2">
            {LAYERS.map(([key, label, what], n) => (
              <li key={key} className="rounded-lg border border-line p-3" style={{ borderLeft: `4px solid var(--series-${[1, 7, 3, 8, 5][n]})` }}>
                <h3 className="text-sm font-semibold">{label}</h3>
                <p className="text-sm text-muted">{what}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">{items.filter((i) => (i as any).layer === key).map((i) => <li key={i.slug}><Link href={i.route} className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-xs font-medium hover:border-accent">{i.name.replace(/\s*\(.+\)$/, "")}</Link></li>)}</ul>
              </li>
            ))}
          </ol>
        </Card>
        <Card>
          <h2 className="text-base font-semibold">Two planes worth protecting</h2>
          <p className="mt-1 text-sm text-muted">Besides the traffic it carries for customers, every network has a management plane (how operators reach and configure equipment) and a control plane (how equipment exchanges routing and signaling information). Both need their own protections.</p>
          <div className="mt-3 overflow-x-auto"><table className="w-full border-collapse text-sm">
            <caption className="sr-only">Comparison of the management plane and the control plane</caption>
            <thead><tr className="text-left text-xs text-muted"><th scope="col" className="py-1.5 pr-3 font-semibold"> </th><th scope="col" className="py-1.5 pr-3 font-semibold">Management plane</th><th scope="col" className="py-1.5 font-semibold">Control plane</th></tr></thead>
            <tbody>{COMPARE.map(([k, a, b]) => <tr key={k} className="border-t border-line align-top"><th scope="row" className="py-2 pr-3 text-left font-medium">{k}</th><td className="py-2 pr-3 text-muted">{a}</td><td className="py-2 text-muted">{b}</td></tr>)}</tbody>
          </table></div>
          <p className="mt-3 text-sm">Go deeper: <Link className="link" href="/cyber-defense/out-of-band-management">out-of-band management</Link> · <Link className="link" href="/cyber-defense/rpki-route-origin-validation">route origin validation</Link> · <Link className="link" href="/academy/how-networks-work">How networks work</Link> · <Link className="link" href="/cyber-defense">defensive controls</Link></p>
        </Card>
      </div>
    )} />;
}
