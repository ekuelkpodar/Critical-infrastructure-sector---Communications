import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Callout, Loading } from "@atlas/ui";
import { PageHeader, crumbsFor } from "@/components/PageHeader";
import { StatExplorer } from "@/components/StatExplorer";

export const metadata: Metadata = { title: "Adoption Statistics", description: "Household Internet subscription statistics from the Census Bureau's American Community Survey: broadband, fixed, cellular-only, satellite and no Internet access, nationally and by state." };

export default function Page() {
  return (
    <div>
      <PageHeader title="Adoption Statistics" crumbs={crumbsFor("/statistics")} badges={<Badge tone="accent">Public statistics</Badge>} description="Household Internet subscription statistics from the Census Bureau's American Community Survey: broadband, fixed, cellular-only, satellite and no Internet access, nationally and by state." />
      <div className="mb-5"><Callout title="What is and is not here">Loaded: ACS 1-year table B28002 counts (with 90% margins of error) and shares derived by the Atlas. Not loaded: network traffic, mobile subscriptions and coverage, which have no keyless official dataset. Shares are derived, so they carry no published margin of error.</Callout></div>
      <Suspense fallback={<Loading />}><StatExplorer domains={["adoption"]} defaultMetric="share-households-broadband" /></Suspense>
    </div>
  );
}
