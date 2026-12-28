import type { Metadata } from "next";
import { ResalePassportClient } from "@/components/modules/ResalePassportClient";

export const metadata: Metadata = {
  title: "Trade-In Estimator & Bluelink Battery Passport",
  description:
    "Estimate multi-brand trade-in value toward Hyundai NEIRA and inspect an interactive 24/32-module Bluelink Battery and Service Health Passport.",
};

export default function ResalePage() {
  return <ResalePassportClient />;
}
