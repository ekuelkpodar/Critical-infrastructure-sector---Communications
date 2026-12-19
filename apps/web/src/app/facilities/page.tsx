import type { Metadata } from "next";
import { Badge, Callout } from "@atlas/ui";
import { ContentBrowser } from "@/components/ContentBrowser";
import { getList } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Network Facility Taxonomy", description: "Educational profiles of the generic kinds of facility that make up communications networks: what each type does, the services it supports and how reliability, cybersecurity and resilience apply." };

export default async function Page() {
  const list = await getList("facility_types");
  return (
    <div>
      <PageHeader title="Network Facility Taxonomy" crumbs={crumbsFor("/facilities")} badges={<Badge>{list.count} facility types</Badge>} description="Educational profiles of the generic kinds of facility that make up communications networks: what each type does, the services it supports and how reliability, cybersecurity and resilience apply." />
      <div className="mb-4"><Callout title="Generic types, not real sites">Every profile describes a category of facility. The Atlas does not map, list or describe individual facilities, their locations, equipment, layouts, network details or security.</Callout></div>
      <ContentBrowser items={list.items} noun="facility types" />
    </div>
  );
}
