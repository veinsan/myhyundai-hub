import Link from "next/link";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#1C1B1B] text-white">
      <div className="mx-auto max-w-[1280px] px-4 py-12 md:px-10">
        {/* Top Hyundai Footer Brand & Link Bar matching hyundai.com/id/id */}
        <div className="flex flex-col justify-between gap-8 border-b border-[#3A3A3A] pb-10 lg:flex-row lg:items-start">
          <div className="max-w-md">
            <div className="flex items-center gap-3">
              <img
                src="/images/hyundai/hyundai-logo-footer.png"
                alt="Hyundai"
                className="h-6 w-auto object-contain"
              />
              <span className="h-4 w-px bg-[#595959]" aria-hidden="true" />
              <span className="text-xs font-semibold tracking-wider uppercase text-[#CCCCCC]">
                myHyundai Hub Prototype
              </span>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#CCCCCC]">
              Refined public ownership prototype built for the 28th Indonesia Accounting Fair (IAF) Business Case Competition. Models PT Hyundai Motors Indonesia&apos;s pre-purchase 3D cabin check, regional UU HKPD tax calculator, Bluelink modular battery passport, and 3-day warranty SLA workflow.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-xs sm:grid-cols-3">
            <div>
              <h2 className="font-semibold text-white">myHyundai Hub</h2>
              <ul className="mt-3 space-y-2 text-[#CCCCCC]">
                <li>
                  <Link href="/" className="hover:text-white hover:underline">
                    Beranda &amp; Model
                  </Link>
                </li>
                <li>
                  <Link href="/cabin" className="hover:text-white hover:underline">
                    3D Cabin Simulator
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
              <h2 className="font-semibold text-white">Ownership &amp; Care</h2>
              <ul className="mt-3 space-y-2 text-[#CCCCCC]">
                <li>
                  <Link href="/resale" className="hover:text-white hover:underline">
                    Trade-In Estimator
                  </Link>
                </li>
                <li>
                  <Link href="/resale" className="hover:text-white hover:underline">
                    Bluelink Battery Passport
                  </Link>
                </li>
                <li>
                  <Link href="/service" className="hover:text-white hover:underline">
                    Warranty &amp; 24h Parts
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h2 className="font-semibold text-white">Kebijakan &amp; Privasi</h2>
              <p className="mt-3 leading-relaxed text-[#CCCCCC]">
                Zero personal data (name, phone, email, NIK) is collected in this prototype, aligned with UU PDP No. 27/2022.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Legal Row echoing hyundai.com/id/id */}
        <div className="mt-6 flex flex-col justify-between gap-4 text-xs text-[#B7B7B7] md:flex-row md:items-center">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/" className="hover:text-white">
              Beranda
            </Link>
            <Link href="/cabin" className="hover:text-white">
              Cari Mobil 3D
            </Link>
            <Link href="/tco" className="hover:text-white">
              Hyundai Finance
            </Link>
            <Link href="/resale" className="hover:text-white">
              Hyundai Promise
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
