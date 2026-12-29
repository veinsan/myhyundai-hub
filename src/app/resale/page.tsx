import type { Metadata } from "next";
import { ResalePassportClient } from "@/components/modules/ResalePassportClient";

export const metadata: Metadata = {
  title: "Estimasi Trade-In & Bluelink Battery Health Passport",
  description:
    "Hitung estimasi nilai Trade-In multi-merek menuju Hyundai NEIRA dan periksa Bluelink Battery & Service Health Passport 24/32 modul.",
};

export default function ResalePage() {
  return <ResalePassportClient />;
}
