import Link from "next/link";
import type { Metadata } from "next";
import { Callout } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Regulatory Intelligence", description: "Laws, regulations, programs, standards and guidance relevant to the communications sector, each with its current status, issuing authority and official source." };
const TYPES = [["law", "Law"], ["regulation", "Regulation"], ["proposed_rule", "Proposed rule"], ["program", "Program"], ["voluntary_standard", "Voluntary standard"], ["guidance", "Guidance"]];
export default function Page() {
  return <Library href="/regulations" table="regulatory_documents" title="Regulatory Intelligence" noun="documents" metaKeys={[{ key: "issuing_authority", tone: "neutral" }]}
    facets={[{ key: "doc_type", label: "Type", values: TYPES.map(([value, label]) => ({ value, label })) }, { key: "category", label: "Area" }]}
    description="The laws, regulations, programs, voluntary standards and guidance that shape communications network reliability, security, emergency communications and consumer protection. Every entry records its current status and when that status was last verified."
    notice={<>
      <Callout tone="caution" title="CIRCIA reporting is not yet in force">The Cyber Incident Reporting for Critical Infrastructure Act of 2022 requires an implementing rule before its reporting obligations apply. CISA published the proposed rule on 4 April 2024 (89 FR 23644); the final rule had not been issued when last verified on 14 December 2026, so no CIRCIA reporting obligation was in force. <Link className="link" href="/regulations/circia">Read the status record</Link>.</Callout>
      <Callout tone="caution" title="Not legal advice">Summaries are educational. Standards are described, not reproduced. Nothing in the Atlas determines whether an organisation complies with any requirement.</Callout>
    </>} />;
}
