import type { Metadata } from "next";
import { PowertrainSimulatorClient } from "@/components/modules/PowertrainSimulatorClient";

export const metadata: Metadata = {
  title: "Simulasi Powertrain 3D & Aliran Energi EV/Hybrid",
  description:
    "Simulasi 3D interaktif yang membandingkan cara kerja Hyundai NEIRA Pure EV, SANTA FE 1.6T-GDi Hybrid, dan STARGAZER Cartenz bensin pada berbagai kecepatan.",
};

export default function PowertrainPage() {
  return <PowertrainSimulatorClient />;
}
