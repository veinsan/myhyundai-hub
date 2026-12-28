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
    default: "myHyundai Hub | Hyundai Indonesia Ownership & 3D Cabin Simulator",
    template: "%s | myHyundai Hub",
  },
  description:
    "Interactive ownership evaluation prototype for Hyundai Indonesia: 3D NEIRA cabin and cargo simulator, 5-year regional TCO and opsen tax calculator, Bluelink modular battery health passport, and transparent warranty and parts tracking.",
  openGraph: {
    title: "myHyundai Hub | Hyundai Indonesia Ownership & 3D Cabin Simulator",
    description:
      "Evaluate Hyundai NEIRA cabin fit in 3D, compare 5-year Indonesian regional taxes across six cities, inspect Bluelink modular battery health, and preview 3-day national warranty tracking.",
    type: "website",
    locale: "en_US",
    siteName: "myHyundai Hub",
  },
  twitter: {
    card: "summary_large_image",
    title: "myHyundai Hub | Hyundai Indonesia Ownership Simulator",
    description:
      "3D Cabin & Cargo Simulator, 5-Year Regional TCO Calculator, Bluelink Battery Passport, and After-Sales Trust Hub.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#000000] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#002C5F] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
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
