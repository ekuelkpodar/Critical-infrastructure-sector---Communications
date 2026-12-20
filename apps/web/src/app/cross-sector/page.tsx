import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Loading } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { api } from "@/lib/api";
import { CrossSectorExplorer } from "./CrossSectorExplorer";

export const metadata: Metadata = { title: "Cross-Sector Dependencies", description: "How the communications sector connects to the other fifteen critical infrastructure sectors: what it provides and what it depends on." };

export default async function Page() {
  const d = await api<any>("/cross-sector");
  return (
    <div>
      <PageHeader title="Cross-Sector Dependencies" crumbs={crumbsFor("/cross-sector")} badges={<><Badge>16 critical infrastructure sectors</Badge><Badge tone="accent">Sector-level relationships only</Badge></>}
        description="Every other critical infrastructure sector relies on communications, and communications in turn depends on energy, transportation, IT and others. Select a sector to see what moves in each direction." />
      <Suspense fallback={<Loading />}><CrossSectorExplorer sectors={d.sectors} note={d.note} sources={d.sources} /></Suspense>
    </div>
  );
}
