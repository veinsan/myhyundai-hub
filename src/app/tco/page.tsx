import type { Metadata } from "next";
import { Suspense } from "react";
import { TcoCalculatorClient } from "@/components/modules/TcoCalculatorClient";

export const metadata: Metadata = {
  title: "5-Year Regional TCO & Tax Calculator",
  description:
    "Compare 5-year ownership cost, UU HKPD 66% regional opsen taxes, energy cost, HCFI installments, and Fleet/B2G payback across six Indonesian cities.",
};

export default function TcoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] px-4 py-12 md:px-10">
          <div className="h-[480px] border border-[#D8D8D8] bg-[#F6F3F2] p-8">
            <p className="text-sm font-semibold text-[#002C5F]">Loading TCO &amp; Tax Calculator</p>
          </div>
        </div>
      }
    >
      <TcoCalculatorClient />
    </Suspense>
  );
}
