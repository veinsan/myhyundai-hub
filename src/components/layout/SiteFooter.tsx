import Link from "next/link";
import { HyundaiOfficialLogo } from "@/components/brand/HyundaiOfficialLogo";
import { HMID_OFFICIAL_CALL_CENTER } from "@/data/dealers";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#1C1B1B] text-white">
      <div className="mx-auto max-w-[1280px] px-4 py-14 md:px-10">
        <div className="flex flex-col justify-between gap-10 border-b border-[#3A3A3A] pb-10 lg:flex-row lg:items-start">
          <div className="max-w-md">
            <HyundaiOfficialLogo variant="white" className="h-[22px] w-auto" />
            <p className="mt-4 text-sm leading-relaxed text-[#D4D4D4]">
              Pre-sale evaluation &amp; ownership hub prototype built for the 28th Indonesia Accounting Fair (IAF) Business Case Competition. Refines hyundai.com/id/id with 3D cabin &amp; POV simulation, EV/Hybrid powertrain energy flow, regional tax transparency, and nearest showroom availability.
            </p>
            <p className="mt-4 text-sm text-[#D4D4D4]">
              HMID 24h Call Center:{" "}
              <a
                href={HMID_OFFICIAL_CALL_CENTER.href}
                className="font-semibold text-white hover:underline"
              >
                {HMID_OFFICIAL_CALL_CENTER.number}
              </a>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
            <div>
              <h2 className="font-semibold text-white">Pre-Sale Evaluators</h2>
              <ul className="mt-3.5 space-y-2.5 text-[#D4D4D4]">
                <li>
                  <Link href="/cabin" className="hover:text-white hover:underline">
                    3D Cabin, Family &amp; POV
                  </Link>
                </li>
                <li>
                  <Link href="/powertrain" className="hover:text-white hover:underline">
                    3D Powertrain &amp; Hybrid Sim
                  </Link>
                </li>
                <li>
                  <Link href="/tco" className="hover:text-white hover:underline">
                    5-Year TCO &amp; Opsen Tax
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-semibold text-white">Showroom &amp; Care</h2>
              <ul className="mt-3.5 space-y-2.5 text-[#D4D4D4]">
                <li>
                  <Link href="/dealers" className="hover:text-white hover:underline">
                    Nearest Dealer &amp; Warranty
                  </Link>
                </li>
                <li>
                  <Link href="/resale" className="hover:text-white hover:underline">
                    Trade-In &amp; Battery Passport
                  </Link>
                </li>
                <li>
                  <Link href="/service" className="hover:text-white hover:underline">
                    After-Sales Trust Hub
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h2 className="font-semibold text-white">Privacy &amp; Compliance</h2>
              <p className="mt-3.5 leading-relaxed text-[#D4D4D4]">
                No personal data (name, phone, email, NIK) is collected in this prototype, aligned with UU PDP No. 27/2022.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-4 text-xs text-[#CCCCCC] md:flex-row md:items-center">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/" className="hover:text-white">
              Beranda
            </Link>
            <Link href="/cabin" className="hover:text-white">
              Kabin 3D &amp; POV
            </Link>
            <Link href="/powertrain" className="hover:text-white">
              Simulasi Mesin
            </Link>
            <Link href="/tco" className="hover:text-white">
              TCO &amp; Pajak
            </Link>
            <Link href="/dealers" className="hover:text-white">
              Temukan Dealer
            </Link>
            <Link href="/service" className="hover:text-white">
              myHyundaiCare
            </Link>
          </div>
          <p className="tabular-nums">
            &copy; {year} myHyundai Hub (28th IAF BCC Academic Prototype &middot; Not an official HMID transactional site).
          </p>
        </div>
      </div>
    </footer>
  );
}
