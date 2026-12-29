import type { Metadata } from "next";
import { Suspense } from "react";
import { CabinSimulatorClient } from "@/components/modules/CabinSimulatorClient";

export const metadata: Metadata = {
  title: "Simulasi Kabin 3D, Keluarga & POV Pengemudi",
  description:
    "Simulasi kabin 3D, pelipatan kursi, posisi duduk keluarga, POV pengemudi, dan bagasi untuk Hyundai NEIRA EV, IONIQ 5, serta STARGAZER Cartenz.",
};

export default function CabinPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] px-4 py-12 md:px-10">
          <div className="h-[520px] border border-[#D8D8D8] bg-[#F6F3F2] p-8">
            <p className="text-sm font-semibold text-[#002C5F]">Memuat Simulasi Kabin 3D</p>
          </div>
        </div>
      }
    >
      <CabinSimulatorClient />
    </Suspense>
  );
}
