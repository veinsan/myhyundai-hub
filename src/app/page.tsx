import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { HomeShowcaseClient } from "@/components/home/HomeShowcaseClient";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import { HYUNDAI_NEWS_ITEMS } from "@/data/hyundaiShowcase";

const PRESALE_MODULES = [
  {
    href: "/cabin",
    stage: "Ruang & Ergonomi",
    title: "Simulasi Kabin 3D, Keluarga & POV Pengemudi",
    metric: "3D 7-Seater + POV Baris 1-3",
    summary:
      "Duduk bersama keluarga (pengemudi, pasangan, anak, balita ISOFIX, hingga Baris 3) di dalam Hyundai NEIRA, IONIQ 5, atau STARGAZER Cartenz, lalu uji kapasitas bagasi.",
    cta: "Buka Simulasi Kabin 3D",
  },
  {
    href: "/powertrain",
    stage: "Mesin & Aliran Energi",
    title: "Simulasi Powertrain 3D EV, Hybrid & Bensin",
    metric: "EV <35 km/h | Cruise | 235 PS",
    summary:
      "Pahami cara Pure EV, Parallel-Series Hybrid 1.6T-GDi, dan mesin bensin menyalurkan tenaga listrik dan BBM dari baterai serta mesin ke roda sesuai kecepatan.",
    cta: "Simulasi Powertrain 3D",
  },
  {
    href: "/tco",
    stage: "Harga, Pajak & Kredit",
    title: "Kalkulator TCO 5 Tahun, Opsen Pajak & HCFI",
    metric: "Hemat pajak EV Rp58,0 jt Tahun 1",
    summary:
      "Bandingkan biaya kepemilikan 5 tahun di Jakarta, Bandung, Surabaya, Semarang, Yogyakarta, dan Makassar lengkap dengan opsen 66% UU HKPD, listrik vs Pertamax, serta mode Fleet/B2G.",
    cta: "Buka Kalkulator TCO & Pajak",
  },
  {
    href: "/dealers",
    stage: "Showroom & Perlindungan",
    title: "Dealer Terdekat, Garansi Resmi & Biaya Servis",
    metric: "Garansi Baterai 8 Thn | Servis 5 Thn",
    summary:
      "Temukan dealer resmi HMID terdekat yang menyediakan unit Test Drive, cek rincian garansi baterai EV 8 tahun, dan bandingkan biaya servis berkala hingga 90.000 km.",
    cta: "Cek Dealer & Garansi",
  },
  {
    href: "/resale",
    stage: "Nilai Jual Kembali",
    title: "Estimasi Trade-In & Bluelink Battery Passport",
    metric: "Modular Rp15-40 jt vs Pack Rp300-400 jt",
    summary:
      "Hitung kisaran nilai Trade-In mobil lama Anda menuju Hyundai NEIRA dan periksa Bluelink Battery Health Passport per modul yang mendukung Hyundai Promise dan RVG.",
    cta: "Cek Trade-In & Battery Passport",
  },
  {
    href: "/service",
    stage: "Kepastian Purnajual",
    title: "After-Sales Trust Hub (Garansi & Parts 24 Jam)",
    metric: "SLA 3 Hari Kerja & 500 SKU Cikarang",
    summary:
      "Pantau alur klaim garansi terpusat dengan opsi banding ke HMID HQ, cari ketersediaan 500 suku cadang prioritas 24 jam, dan lacak progres pemasangan wall-charger NEIRA.",
    cta: "Buka After-Sales Trust Hub",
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
              Semua Pertimbangan Penting Sebelum Membeli Hyundai
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#444444]">
              Setiap modul di bawah membantu calon pembeli mengevaluasi ruang kabin, cara kerja mesin, total pajak daerah 5 tahun, garansi, biaya servis, nilai jual kembali, hingga stok dealer tanpa perlu login.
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
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#595959]">
                      {mod.stage}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-[#002C5F]">
                      {mod.metric}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold leading-snug text-[#000000]">
                    {mod.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">
                    {mod.summary}
                  </p>
                </div>

                <div className="mt-6 pt-2">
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

      {/* SECTION 6: Hyundai Indonesia "Berita" Section */}
      <section className="border-b border-[#D8D8D8] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <div>
            <h2 className="text-[1.5rem] font-semibold leading-[1.3] text-[#000000]">
              Berita &amp; Sorotan NEIRA
            </h2>
            <p className="mt-2 text-base text-[#444444]">
              Perkembangan produk PT Hyundai Motors Indonesia tahun 2026 yang terhubung langsung dengan modul evaluasi myHyundai Hub.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {HYUNDAI_NEWS_ITEMS.map((news) => (
              <article
                key={news.id}
                className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF]"
              >
                <div>
                  <div className="h-[205px] w-full overflow-hidden bg-[#F6F3F2]">
                    <img
                      src={news.imageSrc}
                      alt={news.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <p className="text-xs font-semibold text-[#002C5F]">
                      {news.category} &middot; {news.date}
                    </p>
                    <h3 className="mt-2 text-base font-semibold leading-snug text-[#000000]">
                      {news.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">{news.excerpt}</p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <Link
                    href={news.href}
                    className="inline-flex min-h-[42px] items-center gap-1.5 text-sm font-semibold text-[#002C5F] hover:underline"
                  >
                    <span>Buka modul terkait</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-12">
            <DisclaimerBar
              title="Catatan Integritas Data & Prototipe Kompetisi"
              body="Harga kendaraan mengacu pada publikasi OTR Jakarta 2026 (termasuk kisaran peluncuran Hyundai NEIRA Rp388 juta hingga Rp453 juta). Perhitungan pajak daerah menerapkan ketentuan UU HKPD dan Perda PKB, BBNKB, serta opsen 66% tanpa mengasumsikan insentif PPN DTP (EV) atau PPnBM DTP (hybrid) 2025 yang telah berakhir. Seluruh angka proyeksi pada prototipe ini bersifat ilustratif untuk studi kasus kompetisi dan bukan komitmen resmi HMID."
            />
          </div>
        </div>
      </section>
    </div>
  );
}
