import type { Metadata } from "next";
import { Suspense } from "react";
import { TcoCalculatorClient } from "@/components/modules/TcoCalculatorClient";

export const metadata: Metadata = {
  title: "Kalkulator TCO 5 Tahun & Pajak Daerah",
  description:
    "Bandingkan biaya kepemilikan 5 tahun, opsen pajak daerah 66% UU HKPD, biaya listrik vs Pertamax, cicilan HCFI, dan pengadaan Fleet/B2G di enam kota Indonesia.",
};

export default function TcoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1280px] px-4 py-12 md:px-10">
          <div className="h-[480px] border border-[#D8D8D8] bg-[#F6F3F2] p-8">
            <p className="text-sm font-semibold text-[#002C5F]">Memuat Kalkulator TCO &amp; Pajak</p>
          </div>
        </div>
      }
    >
      <TcoCalculatorClient />
    </Suspense>
  );
}
