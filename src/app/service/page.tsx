import type { Metadata } from "next";
import { ServiceTrustClient } from "@/components/modules/ServiceTrustClient";

export const metadata: Metadata = {
  title: "After-Sales Trust Hub",
  description:
    "Preview HMID centralized warranty claim tracking with 3-business-day SLA and HQ appeal, searchable 24-hour genuine parts catalog, and NEIRA order plus wall-charger milestones.",
};

export default function ServicePage() {
  return <ServiceTrustClient />;
}
