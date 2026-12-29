import type { Metadata } from "next";
import { Suspense } from "react";
import { DealerHubClient } from "@/components/modules/DealerHubClient";

export const metadata: Metadata = {
  title: "Dealer Resmi Terdekat, Garansi & Panduan Servis 5 Tahun",
  description:
    "Temukan dealer resmi Hyundai Indonesia terdekat untuk NEIRA, IONIQ 5, SANTA FE Hybrid, dan STARGAZER Cartenz, beserta garansi resmi dan jadwal servis 5 tahun.",
};

export default function DealersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] px-4 py-12 md:px-10">
          <div className="h-[420px] border border-[#D8D8D8] bg-[#F6F3F2] p-8">
            <p className="text-base font-semibold text-[#002C5F]">Memuat Direktori Dealer Resmi</p>
          </div>
        </div>
      }
    >
      <DealerHubClient />
    </Suspense>
  );
}
