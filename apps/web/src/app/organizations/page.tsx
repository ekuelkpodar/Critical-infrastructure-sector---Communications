import type { Metadata } from "next";
import { Badge, Callout } from "@atlas/ui";
import { ContentBrowser } from "@/components/ContentBrowser";
import { getList } from "@/components/content";
import { PageHeader, crumbsFor } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Corporate Ecosystem", description: "A directory of companies, agencies, associations, standards bodies and research institutions in the communications sector, built from public information." };

export default async function Page() {
  const list = await getList("organizations");
  return (
    <div>
      <PageHeader title="Corporate Ecosystem" crumbs={crumbsFor("/organizations")} badges={<Badge>{list.count} organizations</Badge>}
        description="Who takes part in the sector: carriers, cable and satellite operators, tower and data center companies, equipment makers, government agencies, advisory committees, industry associations, standards bodies and research organizations." />
      <div className="mb-4"><Callout title="Public information only">Profiles summarize what organizations publish about themselves and link to official sites. The Atlas does not assess, rank or infer any organization’s security or reliability performance, and does not assert supplier relationships between named companies.</Callout></div>
      <ContentBrowser items={list.items} noun="organizations" metaKeys={[{ key: "hq_country", tone: "neutral" }]} />
    </div>
  );
}
