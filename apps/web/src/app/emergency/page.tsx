import type { Metadata } from "next";
import { Callout } from "@atlas/ui";
import { Library } from "@/components/Library";

export const metadata: Metadata = { title: "Emergency Preparedness", description: "How communications providers and public safety agencies prepare for, respond to and recover from emergencies: alerting, priority services, 911 continuity, interoperability, disaster reporting, mutual aid and exercises." };
export default function Page() {
  return <Library href="/emergency" table="guidance_topics" qs="?module=emergency-preparedness" title="Emergency Preparedness" noun="topics" description="How communications providers and public safety agencies prepare for, respond to and recover from emergencies: alerting, priority services, 911 continuity, interoperability, disaster reporting, mutual aid and exercises."
    notice={<Callout title="General principles">Educational material about preparedness. In an emergency, follow local authorities and your organisation's own plan.</Callout>} />;
}
