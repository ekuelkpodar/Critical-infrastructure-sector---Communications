import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge, Callout, Loading } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { StatExplorer } from "@/components/StatExplorer";

export const metadata: Metadata = { title: "Economic Intelligence", description: "Establishments, employment, payroll and producer prices for telecommunications, broadcasting and data processing industries." };

export default function Page() {
  return (
    <div>
      <PageHeader title="Economic Intelligence" crumbs={crumbsFor("/economy")} badges={<Badge tone="accent">Public statistics</Badge>} description="Establishments, employment, payroll and producer prices for telecommunications, broadcasting and data processing industries." />
      <div className="mb-5"><Callout title="Choose the right dataset">The same indicator can come from programs that measure differently — for example employment from County Business Patterns (mid-March, annual) and from Current Employment Statistics (monthly estimate). Pick one dataset at a time; the Atlas does not splice them. Revenue, value added, capital expenditure and firm counts are not loaded.</Callout></div>
      <Suspense fallback={<Loading />}><StatExplorer domains={["economic"]} defaultMetric="producer-price-index" /></Suspense>
    </div>
  );
}
