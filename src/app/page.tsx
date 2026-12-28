import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { HomeShowcaseClient } from "@/components/home/HomeShowcaseClient";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import { HYUNDAI_NEWS_ITEMS } from "@/data/hyundaiShowcase";

const PRESALE_MODULES = [
  {
    href: "/cabin",
    stage: "Space & Ergonomics",
    title: "3D Cabin, Family & Driver POV Simulator",
    metric: "7-Seat Blender 3D + Driver/Passenger POV",
    summary:
      "Seat your real family (husband, wife, kids, toddler ISOFIX seat, Row 3) inside Hyundai NEIRA, IONIQ 5, or STARGAZER Cartenz, sit inside Driver/Passenger POV, and verify luggage fit.",
    cta: "Launch 3D Cabin & POV",
  },
  {
    href: "/powertrain",
    stage: "Engine & Energy Flow",
    title: "3D Powertrain & Hybrid/EV Energy Simulator",
    metric: "EV <35 km/h | Cruise | Dual 235 PS",
    summary:
      "See exactly how Pure EV, Parallel-Series Hybrid (1.6T-GDi), and Petrol engines route electric and fuel energy from battery and engine to wheels across Indonesian speeds.",
    cta: "Simulate Powertrain in 3D",
  },
  {
    href: "/tco",
    stage: "Price, Tax & Financing",
    title: "5-Year Regional TCO, Opsen Tax & HCFI",
    metric: "Rp58.0M Year-1 Jakarta EV tax saving",
    summary:
      "Compare 5-year total ownership costs across Jakarta, Bandung, Surabaya, Semarang, Yogyakarta, and Makassar with UU HKPD 66% regional opsen, PLN vs Pertamax, and Fleet/B2G mode.",
    cta: "Open TCO & Tax Calculator",
  },
  {
    href: "/dealers",
    stage: "Showrooms & Protection",
    title: "Nearest Dealers, Official Warranty & Service Costs",
    metric: "8-Yr EV Battery | 5-Yr Service Table",
    summary:
      "Find the nearest authorized HMID showroom stocking your model, review 8-year EV battery & free maintenance coverage, and inspect transparent 15,000-90,000 km service estimates.",
    cta: "Find Dealer & Warranty Guide",
  },
  {
    href: "/resale",
    stage: "Resale Protection",
    title: "Trade-In Estimator & Bluelink Battery Passport",
    metric: "Rp15M-Rp40M modular vs Rp300M-Rp400M pack",
    summary:
      "Estimate your current car's trade-in value toward Hyundai NEIRA and inspect a 24/32-module Bluelink Battery Health Passport supporting Hyundai Promise and capped RVG governance.",
    cta: "Inspect Battery Passport",
  },
  {
    href: "/service",
    stage: "After-Sales Assurance",
    title: "After-Sales Trust Hub (Warranty & 24h Parts)",
    metric: "3-business-day SLA & 500-SKU Cikarang",
    summary:
      "Preview centralized national warranty claim tracking with one-click HMID HQ appeal, searchable 24-hour genuine parts availability, and NEIRA home wall-charger milestones.",
    cta: "Open After-Sales Trust Hub",
  },
] as const;

export default function HomePage() {
  return (
    <div>
      <HomeShowcaseClient />

      {/* SECTION 5: Complete Pre-Sale Evaluation Suite */}
      <section className="border-b border-[#D8D8D8] bg-[#F6F3F2]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <div className="max-w-3xl">
            <h2 className="text-[1.5rem] font-semibold leading-[1.3] text-[#000000]">
              Everything a Buyer Needs Before Buying a Hyundai
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#333333]">
              Refining hyundai.com/id/id into a complete pre-sale decision hub: cabin ergonomics, live powertrain physics, regional taxes, warranty coverage, 5-year service costs, resale protection, and nearest dealers without logging in.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PRESALE_MODULES.map((mod) => (
              <div
                key={mod.href}
                className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF] p-6 transition-colors duration-150 hover:border-[#002C5F]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D8D8] pb-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#4A4A4A]">
                      {mod.stage}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-[#002C5F]">
                      {mod.metric}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold leading-snug text-[#000000]">
                    {mod.title}
                  </h3>
                  <p className="mt-2.5 text-base leading-relaxed text-[#333333]">
                    {mod.summary}
                  </p>
                </div>

                <div className="mt-6">
                  <Link
                    href={mod.href}
                    className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#002C5F] hover:text-[#063162] hover:underline"
                  >
                    <span>{mod.cta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: Hyundai Indonesia "Berita" Section (Refined from home-news-thumbnail) */}
      <section className="border-b border-[#D8D8D8] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <div>
            <h2 className="text-[1.5rem] font-semibold leading-[1.3] text-[#000000]">
              Berita &amp; Sorotan NEIRA
            </h2>
            <p className="mt-2 text-base text-[#4A4A4A]">
              Latest 2026 Hyundai Motors Indonesia product milestones connected directly to myHyundai Hub evaluators.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {HYUNDAI_NEWS_ITEMS.map((news) => (
              <article
                key={news.id}
                className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF]"
              >
                <div>
                  <div className="h-[205px] w-full overflow-hidden bg-[#ECEAE6]">
                    <img
                      src={news.imageSrc}
                      alt={news.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-semibold text-[#002C5F]">
                      {news.category} &middot; {news.date}
                    </p>
                    <h3 className="mt-2 text-base font-semibold leading-snug text-[#000000]">
                      {news.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#333333]">{news.excerpt}</p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={news.href}
                    className="inline-flex min-h-[42px] items-center gap-1.5 text-sm font-semibold text-[#002C5F] hover:underline"
                  >
                    <span>Explore related module</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-12">
            <DisclaimerBar
              title="Competition Prototype & Data Integrity Notice"
              body="Vehicle pricing reflects 2026 OTR Jakarta disclosures (including Hyundai NEIRA launch range Rp388M-Rp453M). Regional tax calculations apply UU HKPD and provincial Perda PKB/BBNKB/opsen schedules without assuming expired 2025 PPN DTP (EV) or PPnBM DTP (hybrid) fiscal subsidies. Target adoption figures (30% platform-initiated Neira orders by 2028, 90% 3-day SLA) are illustrative competition goals, not official HMID commitments."
            />
          </div>
        </div>
      </section>
    </div>
  );
}
