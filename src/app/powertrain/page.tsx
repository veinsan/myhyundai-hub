import type { Metadata } from "next";
import { PowertrainSimulatorClient } from "@/components/modules/PowertrainSimulatorClient";

export const metadata: Metadata = {
  title: "3D Powertrain & Hybrid/EV Energy-Flow Simulator",
  description:
    "Interactive 3D Blender powertrain simulation comparing how Hyundai NEIRA Pure EV, SANTA FE 1.6T-GDi Hybrid, and STARGAZER Cartenz Petrol work across speeds.",
};

export default function PowertrainPage() {
  return <PowertrainSimulatorClient />;
}
