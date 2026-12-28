import type { Metadata } from "next";
import { Suspense } from "react";
import { DealerHubClient } from "@/components/modules/DealerHubClient";

export const metadata: Metadata = {
  title: "Authorized Dealers, Warranty & 5-Year Service Guide",
  description:
    "Find the nearest authorized Hyundai Indonesia showroom stocking NEIRA, IONIQ 5, SANTA FE Hybrid, and STARGAZER Cartenz, plus official warranty and 5-year service schedules.",
};

export default function DealersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] px-4 py-12 md:px-10">
          <div className="h-[420px] border border-[#D8D8D8] bg-[#F6F3F2] p-8">
            <p className="text-base font-semibold text-[#002C5F]">Loading Authorized Dealer Directory</p>
          </div>
        </div>
      }
    >
      <DealerHubClient />
    </Suspense>
  );
}
