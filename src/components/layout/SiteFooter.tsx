import Link from "next/link";
import { HyundaiOfficialLogo } from "@/components/brand/HyundaiOfficialLogo";
import { HMID_OFFICIAL_CALL_CENTER } from "@/data/dealers";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#1C1B1B] text-white">
      <div className="mx-auto max-w-[1280px] px-4 py-14 md:px-10">
        <div className="flex flex-col justify-between gap-10 border-b border-[#444444] pb-10 lg:flex-row lg:items-start">
          <div className="max-w-md">
            <HyundaiOfficialLogo variant="white" className="h-[22px] w-auto" />
            <p className="mt-4 text-sm leading-relaxed text-[#D8D8D8]">
              Prototipe evaluasi pre-sale dan kepemilikan untuk 28th Indonesia Accounting Fair (IAF) Business Case Competition. Menyempurnakan hyundai.com/id/id dengan simulasi kabin 3D dan POV, aliran energi Powertrain EV/Hybrid, transparansi pajak daerah, serta ketersediaan dealer terdekat.
            </p>
            <p className="mt-4 text-sm text-[#D8D8D8]">
              Call Center HMID 24 Jam:{" "}
              <a
                href={HMID_OFFICIAL_CALL_CENTER.href}
                className="font-semibold tabular-nums text-white hover:underline"
              >
                {HMID_OFFICIAL_CALL_CENTER.number}
              </a>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
            <div>
              <h2 className="font-semibold text-white">Evaluasi Pre-Sale</h2>
              <ul className="mt-3.5 space-y-2.5 text-[#D8D8D8]">
                <li>
                  <Link href="/cabin" className="hover:text-white hover:underline">
                    Kabin 3D, Keluarga &amp; POV
                  </Link>
                </li>
                <li>
                  <Link href="/powertrain" className="hover:text-white hover:underline">
                    Simulasi Powertrain 3D
                  </Link>
                </li>
                <li>
                  <Link href="/tco" className="hover:text-white hover:underline">
                    TCO 5 Tahun &amp; Opsen Pajak
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-semibold text-white">Dealer &amp; Perlindungan</h2>
              <ul className="mt-3.5 space-y-2.5 text-[#D8D8D8]">
                <li>
                  <Link href="/dealers" className="hover:text-white hover:underline">
                    Dealer Terdekat &amp; Garansi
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
              <h2 className="font-semibold text-white">Privasi &amp; Kepatuhan</h2>
              <p className="mt-3.5 leading-relaxed text-[#D8D8D8]">
                Prototipe ini tidak mengumpulkan data pribadi (nama, nomor ponsel, email, atau NIK) sesuai prinsip UU PDP No. 27 Tahun 2022.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-4 text-sm text-[#D8D8D8] md:flex-row md:items-center">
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
          <p className="text-xs tabular-nums text-[#B7B7B7]">
            &copy; {year} myHyundai Hub (Prototipe Akademik 28th IAF BCC &middot; Bukan situs transaksi resmi HMID).
          </p>
        </div>
      </div>
    </footer>
  );
}
