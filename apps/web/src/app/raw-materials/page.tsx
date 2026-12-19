import type { Metadata } from "next";
import { Badge, Callout } from "@atlas/ui";
import { ContentBrowser } from "@/components/ContentBrowser";
import { getList } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Critical Inputs", description: "The inputs communications networks depend on - radio spectrum, optical fiber, copper, semiconductors, critical minerals, electric power and backup fuel, rights of way, timing signals, software and skilled people - and what depends on each." };

export default async function Page() {
  const list = await getList("materials");
  return (
    <div>
      <PageHeader title="Critical Inputs" crumbs={crumbsFor("/raw-materials")} badges={<Badge>{list.count} critical inputs</Badge>} description="The inputs communications networks depend on - radio spectrum, optical fiber, copper, semiconductors, critical minerals, electric power and backup fuel, rights of way, timing signals, software and skilled people - and what depends on each." />
      <div className="mb-4"><Callout title="Dependencies, not inventories">Profiles describe categories of input at national level. The Atlas does not hold supplier relationships, stock levels or sourcing details for any real organization or site.</Callout></div>
      <ContentBrowser items={list.items} noun="critical inputs" />
    </div>
  );
}
