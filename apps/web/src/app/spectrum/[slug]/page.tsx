import Link from "next/link";
import { Card, DefinitionList } from "@atlas/ui";
import { formatHz } from "@atlas/visualizations";
import { ContentDetailPage, detailMetadata } from "@/components/content";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { return detailMetadata("spectrum_bands", (await params).slug); }

export default async function Band({ params }: P) {
  const { slug } = await params;
  return <ContentDetailPage table="spectrum_bands" slug={slug} moduleHref="/spectrum"
    order={["frequency_range", "propagation", "primary_services", "us_allocation_notes", "critical_infrastructure_role", "interference_and_resilience", "standards_and_resources"]}
    aside={(d) => (
      <Card>
        <h2 className="mb-2 text-base font-semibold">Band facts</h2>
        <DefinitionList items={[
          ["Lower edge", formatHz(d.low_hz)], ["Upper edge", formatHz(d.high_hz)], ["ITU band", d.itu_designation],
          ["Allocation authority", d.allocation_authority], ["Group", d.category],
        ]} />
        <p className="mt-3 text-sm"><Link className="link" href="/spectrum">Compare with every band on the spectrum chart</Link></p>
      </Card>
    )} />;
}
