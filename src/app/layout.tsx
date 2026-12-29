import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "myHyundai Hub | Evaluasi Pre-Sale & Simulasi Kabin 3D Hyundai Indonesia",
    template: "%s | myHyundai Hub",
  },
  description:
    "Prototipe evaluasi pre-sale dan kepemilikan Hyundai Indonesia: simulasi kabin dan bagasi 3D NEIRA, kalkulator TCO dan pajak daerah 5 tahun, Bluelink Battery Health Passport, serta pelacak garansi dan suku cadang 24 jam.",
  openGraph: {
    title: "myHyundai Hub | Evaluasi Pre-Sale & Simulasi Kabin 3D Hyundai Indonesia",
    description:
      "Uji ruang kabin Hyundai NEIRA dalam 3D, bandingkan pajak daerah di enam kota Indonesia, cek Bluelink Battery Health Passport, dan lihat pelacak garansi 3 hari kerja.",
    type: "website",
    locale: "id_ID",
    siteName: "myHyundai Hub",
  },
  twitter: {
    card: "summary_large_image",
    title: "myHyundai Hub | Evaluasi Kepemilikan Hyundai Indonesia",
    description:
      "Simulasi Kabin 3D & POV, Kalkulator TCO & Opsen 5 Tahun, Bluelink Battery Passport, dan After-Sales Trust Hub.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={plusJakartaSans.variable}>
      <body className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#000000] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#002C5F] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Langsung ke konten utama
        </a>
        <SiteHeader />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
