"use client";

import {
  CalendarCheck,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  ShieldCheck,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import {
  AUTHORIZED_DEALERS,
  FIVE_YEAR_SERVICE_SCHEDULE,
  HMID_OFFICIAL_CALL_CENTER,
  HYUNDAI_WARRANTY_COVERAGE,
  type AuthorizedDealer,
} from "@/data/dealers";

const CITY_FILTERS = [
  { id: "all", label: "Semua 6 Kota" },
  { id: "jakarta", label: "Jakarta & BSD" },
  { id: "bandung", label: "Bandung" },
  { id: "surabaya", label: "Surabaya" },
  { id: "semarang", label: "Semarang" },
  { id: "yogyakarta", label: "Yogyakarta" },
  { id: "makassar", label: "Makassar" },
] as const;

const MODEL_FILTERS = [
  { id: "all", label: "Semua Model Hyundai" },
  { id: "neira-ev", label: "Hyundai NEIRA EV" },
  { id: "ioniq5", label: "Hyundai IONIQ 5" },
  { id: "kona-ev", label: "KONA Electric" },
  { id: "santa-fe", label: "All-New SANTA FE Hybrid" },
  { id: "stargazer-cartenz", label: "STARGAZER Cartenz" },
  { id: "creta", label: "The New CRETA" },
] as const;

export function DealerHubClient() {
  const searchParams = useSearchParams();
  const initialModel = searchParams.get("model");
  const validInitialModel = MODEL_FILTERS.some((m) => m.id === initialModel)
    ? (initialModel as (typeof MODEL_FILTERS)[number]["id"])
    : "all";

  const [cityFilter, setCityFilter] = useState<(typeof CITY_FILTERS)[number]["id"]>("all");
  const [modelFilter, setModelFilter] = useState<(typeof MODEL_FILTERS)[number]["id"]>(validInitialModel);
  const [onlyFastCharger, setOnlyFastCharger] = useState<boolean>(false);
  const [selectedDealerForSlot, setSelectedDealerForSlot] = useState<string | null>(null);
  const [selectedSlotDay, setSelectedSlotDay] = useState<string>("Sabtu 10.00 WIB");

  const filteredDealers = useMemo(() => {
    return AUTHORIZED_DEALERS.filter((dealer) => {
      if (cityFilter !== "all" && dealer.cityId !== cityFilter) return false;
      if (
        modelFilter !== "all" &&
        !dealer.availableModels.includes(modelFilter as AuthorizedDealer["availableModels"][number])
      ) {
        return false;
      }
      if (onlyFastCharger && !dealer.services.includes("EV Fast Charger")) return false;
      return true;
    });
  }, [cityFilter, modelFilter, onlyFastCharger]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#D8D8D8] pb-8 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
            Dealer Resmi Terdekat, Garansi &amp; Panduan Servis 5 Tahun
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-[#444444]">
            Temukan dealer resmi PT Hyundai Motors Indonesia terdekat yang menyediakan model pilihan Anda, periksa cakupan garansi baterai EV 8 tahun, dan bandingkan jadwal servis berkala 5 tahun sebelum membeli.
          </p>
        </div>

        <div className="border border-[#002C5F] bg-[#F6F3F2] px-5 py-4 text-sm">
          <p className="font-semibold text-[#002C5F]">Call Center HMID 24 Jam</p>
          <a
            href={HMID_OFFICIAL_CALL_CENTER.href}
            className="mt-1 block text-lg font-bold tabular-nums text-[#000000] hover:text-[#002C5F] hover:underline"
          >
            {HMID_OFFICIAL_CALL_CENTER.number}
          </a>
          <p className="mt-0.5 text-xs text-[#595959]">{HMID_OFFICIAL_CALL_CENTER.hours}</p>
        </div>
      </div>

      {/* Section 1: Interactive Showroom & Test-Drive Availability Finder */}
      <section className="mt-8" aria-label="Dealer Resmi Hyundai Indonesia">
        <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label htmlFor="dealer-city" className="block text-sm font-semibold text-[#000000]">
                Filter Kota / Wilayah
              </label>
              <select
                id="dealer-city"
                value={cityFilter}
                onChange={(e) =>
                  setCityFilter(e.target.value as (typeof CITY_FILTERS)[number]["id"])
                }
                className="mt-1.5 min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
              >
                {CITY_FILTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5">
              <label htmlFor="dealer-model" className="block text-sm font-semibold text-[#000000]">
                Ketersediaan Unit Display &amp; Test Drive
              </label>
              <select
                id="dealer-model"
                value={modelFilter}
                onChange={(e) =>
                  setModelFilter(e.target.value as (typeof MODEL_FILTERS)[number]["id"])
                }
                className="mt-1.5 min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
              >
                {MODEL_FILTERS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="flex min-h-[46px] cursor-pointer items-center gap-2 border border-[#B7B7B7] bg-white px-3 text-sm font-semibold text-[#000000]">
                <input
                  type="checkbox"
                  checked={onlyFastCharger}
                  onChange={(e) => setOnlyFastCharger(e.target.checked)}
                  className="h-4 w-4 accent-[#002C5F]"
                />
                <span>EV Charger</span>
              </label>
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm text-[#444444]">
          Menampilkan <strong className="tabular-nums text-[#000000]">{filteredDealers.length}</strong> dealer resmi HMID yang sesuai dengan filter Anda.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredDealers.map((dealer) => {
            const slotOpen = selectedDealerForSlot === dealer.id;
            return (
              <article
                key={dealer.id}
                className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF] p-6"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-semibold text-[#000000]">{dealer.name}</h2>
                      <p className="mt-0.5 text-sm font-medium text-[#002C5F]">
                        {dealer.area} &middot; {dealer.cityLabel}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#E6F7FB] px-2.5 py-1 text-xs font-semibold text-[#002C5F]">
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      EV Ready 3S
                    </span>
                  </div>

                  <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-[#444444]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#595959]" aria-hidden="true" />
                    <span>{dealer.address}</span>
                  </p>

                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#444444]">
                    <a
                      href={dealer.phoneHref}
                      className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-[#002C5F] hover:underline"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      {dealer.phone}
                    </a>
                    <span className="inline-flex items-center gap-1.5 text-[#595959]">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      {dealer.hours}
                    </span>
                  </div>

                  <div className="mt-4 border-t border-[#D8D8D8] pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#595959]">
                      Unit Display &amp; Test Drive Tersedia
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {dealer.testDriveUnits.map((u) => (
                        <span
                          key={u}
                          className="border border-[#D8D8D8] bg-[#F6F3F2] px-2.5 py-1 text-xs font-semibold text-[#000000]"
                        >
                          {u}
                        </span>
                      ))}
                    </div>
                  </div>

                  {slotOpen && (
                    <div className="mt-4 border border-[#002C5F] bg-[#F6F3F2] p-4 text-sm">
                      <p className="font-semibold text-[#002C5F]">
                        Pratinjau Jadwal Test Drive ({dealer.name})
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[#444444]">
                        Pilih waktu kunjungan lalu hubungi dealer secara langsung untuk konfirmasi unit (prototipe ini tidak menyimpan data pribadi).
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {["Jumat 14.00 WIB", "Sabtu 10.00 WIB", "Minggu 11.00 WIB"].map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedSlotDay(slot)}
                            className={`min-h-[38px] border px-3 text-xs font-semibold ${
                              selectedSlotDay === slot
                                ? "border-[#002C5F] bg-[#002C5F] text-white"
                                : "border-[#B7B7B7] bg-white text-[#000000]"
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                      <p className="mt-3 text-sm font-medium text-[#15803D]">
                        Slot tersedia untuk {selectedSlotDay}. Hubungi {dealer.phone} untuk mengunci unit.
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDealerForSlot(slotOpen ? null : dealer.id)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 bg-[#002C5F] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#063162]"
                  >
                    <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                    {slotOpen ? "Tutup Pratinjau Slot" : "Cek Slot Test Drive"}
                  </button>
                  <a
                    href={dealer.phoneHref}
                    className="inline-flex min-h-[44px] items-center justify-center border border-[#000000] bg-white px-4 text-sm font-semibold text-[#000000] transition-colors hover:bg-[#F2F2F2]"
                  >
                    Hubungi Dealer
                  </a>
                  <a
                    href={dealer.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 border border-[#D8D8D8] bg-[#F6F3F2] px-4 text-sm font-semibold text-[#000000] hover:border-[#002C5F]"
                  >
                    Maps
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Official Pre-Sale Warranty & myHyundaiCare Coverage */}
      <section className="mt-14 border-t border-[#D8D8D8] pt-12">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <h2 className="text-[1.5rem] font-semibold text-[#000000]">
              Garansi Resmi &amp; Perlindungan Kepemilikan
            </h2>
            <p className="mt-2 text-base leading-relaxed text-[#444444]">
              Setiap calon pembeli dapat memeriksa ketentuan garansi Hyundai Indonesia, jaminan suku cadang 24 jam dari Cikarang, dan alur SLA nasional sebelum bertransaksi.
            </p>
          </div>
          <Link
            href="/service"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center border border-[#002C5F] bg-white px-5 text-sm font-semibold text-[#002C5F] hover:bg-[#F6F3F2]"
          >
            Buka Pelacak Garansi &amp; Suku Cadang &rarr;
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {HYUNDAI_WARRANTY_COVERAGE.map((w) => (
            <div key={w.id} className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF] p-6">
              <div>
                <div className="flex items-center gap-2 text-[#002C5F]">
                  <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-bold tabular-nums">{w.term}</span>
                </div>
                <h3 className="mt-2.5 text-base font-semibold text-[#000000]">{w.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#444444]">{w.scope}</p>
              </div>
              <p className="mt-4 border-t border-[#D8D8D8] pt-3 text-sm font-medium leading-relaxed text-[#002C5F]">
                {w.preSaleValue}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Transparent 5-Year Periodic Service Schedule (EV vs Hybrid vs Petrol) */}
      <section className="mt-14 border-t border-[#D8D8D8] pt-12">
        <h2 className="text-[1.5rem] font-semibold text-[#000000]">
          Jadwal Servis Berkala 5 Tahun &amp; Perbandingan Biaya
        </h2>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-[#444444]">
          Ilustrasi perawatan berkala 15.000 km hingga 90.000 km di bengkel resmi, membandingkan Pure EV (NEIRA), Hybrid (SANTA FE), dan bensin (STARGAZER Cartenz).
        </p>

        <div className="mt-6 overflow-x-auto border border-[#D8D8D8] bg-[#FFFFFF]">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D8D8D8] bg-[#F2F2F2] font-semibold text-[#000000]">
                <th className="px-5 py-4">Interval</th>
                <th className="px-5 py-4">Pure EV (NEIRA)</th>
                <th className="px-5 py-4">Hybrid (SANTA FE HEV)</th>
                <th className="px-5 py-4">Bensin (STARGAZER ICE)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8D8D8]">
              {FIVE_YEAR_SERVICE_SCHEDULE.map((row) => (
                <tr key={row.intervalKm} className="hover:bg-[#F6F3F2]">
                  <td className="px-5 py-4 font-semibold tabular-nums text-[#000000]">
                    {row.intervalKm}
                  </td>
                  <td className="px-5 py-4">
                    <p className="leading-relaxed text-[#444444]">{row.evTasks}</p>
                    <p className="mt-1 font-semibold tabular-nums text-[#15803D]">
                      {row.evEstimateIdr}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="leading-relaxed text-[#444444]">{row.hybridTasks}</p>
                    <p className="mt-1 font-semibold tabular-nums text-[#002C5F]">
                      {row.hybridEstimateIdr}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="leading-relaxed text-[#444444]">{row.iceTasks}</p>
                    <p className="mt-1 font-semibold tabular-nums text-[#000000]">
                      {row.iceEstimateIdr}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-10">
        <DisclaimerBar
          title="Catatan Ketersediaan Dealer & Estimasi Servis"
          body="Alamat dan nomor telepon mengacu pada jaringan dealer resmi PT Hyundai Motors Indonesia di Jakarta, Tangerang, Bandung, Surabaya, Semarang, Yogyakarta, dan Makassar. Ketersediaan unit Test Drive serta biaya servis berkala setelah periode gratis bersifat ilustratif; konfirmasi stok dan ketentuan garansi terbaru langsung ke dealer tujuan."
        />
      </div>
    </div>
  );
}
