import type { Metadata } from "next";
import { ServiceTrustClient } from "@/components/modules/ServiceTrustClient";

export const metadata: Metadata = {
  title: "After-Sales Trust Hub (Garansi & Suku Cadang 24 Jam)",
  description:
    "Pantau pelacak klaim garansi terpusat HMID dengan SLA 3 hari kerja dan banding HQ, katalog suku cadang asli 24 jam, serta progres pesanan dan wall-charger NEIRA.",
};

export default function ServicePage() {
  return <ServiceTrustClient />;
}
