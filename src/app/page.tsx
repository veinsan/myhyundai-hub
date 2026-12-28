import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { HomeShowcaseClient } from "@/components/home/HomeShowcaseClient";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import { HYUNDAI_NEWS_ITEMS } from "@/data/hyundaiShowcase";

const OWNERSHIP_MODULES = [
  {
    href: "/cabin",
    stage: "Pre-Purchase Fit",
    title: "3D Cabin and Cargo Simulator",
    metric: "245 L to 1,760 L + 22 L frunk",
    summary:
      "Fold Row 2 and Row 3 seats on Hyundai NEIRA, IONIQ 5, or STARGAZER Cartenz and load real millimeter-scaled family gear to verify fit before visiting a showroom.",
    cta: "Launch 3D Cabin Simulator",
  },
  {
    href: "/tco",
    stage: "Financial Evaluation",
    title: "5-Year Regional TCO and Tax Calculator",
    metric: "Rp58.0M Year-1 Jakarta EV tax saving",
    summary:
      "Compare NEIRA EV against petrol and hybrid rivals across Jakarta, Bandung, Surabaya, Semarang, Yogyakarta, and Makassar with 66% regional opsen, PLN vs Pertamax, HCFI installments, and Fleet/B2G mode.",
    cta: "Open TCO & Tax Calculator",
  },
  {
    href: "/resale",
    stage: "Resale Protection",
    title: "Trade-In Estimator and Bluelink Battery Passport",
    metric: "Rp15M-Rp40M modular vs Rp300M-Rp400M pack",
    summary:
      "Estimate multi-brand trade-in value toward NEIRA and inspect a 24- or 32-module Bluelink Battery Health Passport supporting Hyundai Promise and capped RVG governance.",
    cta: "Inspect Battery Passport",
  },
  {
    href: "/service",
    stage: "After-Sales Assurance",
    title: "After-Sales Trust Hub",
    metric: "3-business-day SLA & 500-SKU 24h parts",
    summary:
      "Preview centralized national warranty claim tracking with one-click HMID HQ appeal, searchable Cikarang 24-hour genuine parts availability, and NEIRA home wall-charger installation milestones.",
    cta: "Open After-Sales Trust Hub",
  },
] as const;

const CASE_EVIDENCE_ROWS = [
  {
    gap: "Family buyers doubt 3-row EV practicality before visiting a dealer",
    baseline: "Static brochure tables on existing HMID pages",
    solution: "Interactive 3D Cabin & Cargo Simulator with live seat-fold and overflow checks",
    href: "/cabin",
  },
  {
    gap: "Regional tax confusion (UU HKPD 66% opsen) hides EV 5-year savings",
    baseline: "No provincial PKB/BBNKB/opsen or Fleet B2G TCO comparison tool",
    solution: "6-city Regional TCO & Tax Calculator with Retail and Fleet/B2G Perpres 46/2025 note",
    href: "/tco",
  },
  {
    gap: "Used Ioniq 5 resale dropped 40%-57% due to opaque battery degradation fear",
    baseline: "Buyers fear Rp300M-Rp400M full-pack replacement costs",
    solution: "Bluelink per-module SoH Passport proving Rp15M-Rp40M single-module serviceability",
    href: "/resale",
  },
  {
    gap: "8.5% 1-star Jabodetabek dealer reviews (vs 3.4% Toyota) over inconsistent claims & parts",
    baseline: "22 of 23 documented buyer regrets cited inconsistent dealer rulings or parts waits",
    solution: "Centralized 3-day SLA Warranty Tracker, HQ appeal trigger, and 500-SKU 24h Parts Checker",
    href: "/service",
  },
] as const;

export default function HomePage() {
  return (
    <div>
      <HomeShowcaseClient />

      {/* SECTION 4: myHyundai Hub Four-Stage Ownership Modules */}
      <section className="border-b border-[#D8D8D8] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <div className="max-w-2xl">
            <h2 className="text-[1.5rem] font-semibold leading-[1.3] text-[#000000]">
              myHyundai Hub: Four Ownership Tools in One Public Experience
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#444444]">
              Extending hyundai.com/id/id beyond brochure specs: every module works directly in your browser with zero login wall and deterministic local calculations.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {OWNERSHIP_MODULES.map((mod) => (
              <div
                key={mod.href}
                className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF] p-6 transition-colors duration-150 hover:border-[#002C5F]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D8D8] pb-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#595959]">
                      {mod.stage}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-[#002C5F]">
                      {mod.metric}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[1.125rem] font-semibold text-[#000000]">
                    {mod.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">{mod.summary}</p>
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

      {/* SECTION 5: Hyundai Indonesia "Berita" Section (Refined from home-news-thumbnail) */}
      <section className="border-b border-[#D8D8D8] bg-[#F6F3F2]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-[1.5rem] font-semibold leading-[1.3] text-[#000000]">
                Berita &amp; Sorotan NEIRA
              </h2>
              <p className="mt-2 text-sm text-[#595959]">
                Latest 2026 Hyundai Motors Indonesia product milestones connected directly to myHyundai Hub evaluators.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {HYUNDAI_NEWS_ITEMS.map((news) => (
              <article
                key={news.id}
                className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF]"
              >
                <div>
                  <div className="h-[200px] w-full overflow-hidden bg-[#ECEAE6]">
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
                    <p className="mt-2 text-sm leading-relaxed text-[#444444]">{news.excerpt}</p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <Link
                    href={news.href}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#002C5F] hover:underline"
                  >
                    <span>Explore related module</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: 28th IAF Case Study Evidence Matrix & Disclaimer */}
      <section className="bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <div className="max-w-3xl">
            <h2 className="text-[1.5rem] font-semibold leading-[1.3] text-[#000000]">
              Why Hyundai Indonesia&apos;s Web Experience Needs Refinement
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#444444]">
              Between 2023 and 2025, PT Hyundai Motors Indonesia saw profit before tax decline 89.0% (Rp999B to Rp110B) as annual unit sales fell from 35,700 to 19,600. Each myHyundai Hub module addresses a documented buyer or owner barrier.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto border border-[#D8D8D8] bg-[#FFFFFF]">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8D8D8] bg-[#F2F2F2] text-xs font-semibold uppercase tracking-wide text-[#444444]">
                  <th className="px-5 py-3.5">Documented Buyer / Owner Barrier</th>
                  <th className="px-5 py-3.5">Current Web Gap</th>
                  <th className="px-5 py-3.5">myHyundai Hub Refinement</th>
                  <th className="px-5 py-3.5 text-right">Module</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8D8D8]">
                {CASE_EVIDENCE_ROWS.map((row) => (
                  <tr key={row.href} className="hover:bg-[#F6F3F2]">
                    <td className="px-5 py-4 font-medium text-[#000000]">{row.gap}</td>
                    <td className="px-5 py-4 text-[#595959]">{row.baseline}</td>
                    <td className="px-5 py-4 text-[#000000]">{row.solution}</td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={row.href}
                        className="font-semibold text-[#002C5F] hover:underline"
                      >
                        Inspect &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8">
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
