import type { Metadata } from "next";
import { Suspense } from "react";
import { Badge, Callout, Loading } from "@atlas/ui";
import { PageHeader } from "@/components/PageHeader";
import { BestPracticesExplorer } from "./BestPracticesExplorer";

export const metadata: Metadata = { title: "CSRIC Best Practices", description: "Search the voluntary communications reliability and security best practices published by the FCC (CSRIC and its predecessor councils), by network type, industry role and keyword." };

export default function Page() {
  return (
    <div className="space-y-5">
      <PageHeader title="CSRIC Best Practices" crumbs={[{ href: "/", label: "Home" }, { href: "/browse/security", label: "Security and Reliability" }, { label: "CSRIC Best Practices" }]}
        badges={<><Badge tone="accent">FCC Open Data</Badge><Badge>Verbatim text</Badge></>}
        description="For three decades the FCC's advisory councils — the Network Reliability and Interoperability Councils and the Communications Security, Reliability and Interoperability Council (CSRIC) — have written voluntary best practices for network operators, service providers, equipment suppliers, property managers and public safety. Search them here." />
      <Callout title="Voluntary, and reproduced as published">Best practices are recommendations, not requirements, and the councils intended operators to judge which apply to their networks. The Atlas reproduces the FCC dataset&apos;s text verbatim and adds only a short title (the first sentence). Inclusion here does not mean any organisation follows, or should be assessed against, a given practice.</Callout>
      <Suspense fallback={<Loading />}><BestPracticesExplorer /></Suspense>
    </div>
  );
}
