"use client";

import { CheckCircle2, ShieldCheck, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import {
  BATTERY_COST_COMPARISON,
  BATTERY_PASSPORTS,
  CAPPED_RVG_GOVERNANCE_RULES,
  TRADE_IN_CATALOG,
} from "@/data/resaleAndBattery";
import {
  calculateTradeInEstimate,
  type VehicleConditionTier,
} from "@/lib/calculators/tradeIn";
import { formatIdr, formatIdrMillions, formatNumber } from "@/lib/format";

function VerificationQrBadge({ code }: { code: string }) {
  const cells = useMemo(() => {
    let seed = 0;
    for (let i = 0; i < code.length; i++) {
      seed = (seed * 31 + code.charCodeAt(i)) % 997;
    }
    const grid: boolean[] = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const corner =
          (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
        if (corner) {
          grid.push(true);
        } else {
          grid.push(((seed + r * 17 + c * 29) % 5) < 2);
        }
      }
    }
    return grid;
  }, [code]);

  return (
    <div className="flex items-center gap-3 border border-[#D8D8D8] bg-white p-3.5">
      <svg
        width="54"
        height="54"
        viewBox="0 0 90 90"
        aria-label={`Kode QR verifikasi untuk ${code}`}
        className="shrink-0"
      >
        <rect width="90" height="90" fill="#FFFFFF" />
        {cells.map((filled, idx) => {
          if (!filled) return null;
          const r = Math.floor(idx / 9);
          const c = idx % 9;
          return (
            <rect
              key={`qr-${r}-${c}`}
              x={c * 10 + 1}
              y={r * 10 + 1}
              width="8"
              height="8"
              fill="#002C5F"
            />
          );
        })}
      </svg>
      <div className="text-xs">
        <p className="font-semibold text-[#000000]">Catatan Terverifikasi Bluelink</p>
        <p className="mt-0.5 font-mono text-xs text-[#002C5F]">{code}</p>
        <p className="mt-0.5 text-xs text-[#595959]">ID sampel prototipe (bukan VIN asli)</p>
      </div>
    </div>
  );
}

export function ResalePassportClient() {
  const [selectedModelId, setSelectedModelId] = useState<string>(TRADE_IN_CATALOG[0].id);
  const [year, setYear] = useState<number>(2022);
  const [mileageKm, setMileageKm] = useState<number>(52_000);
  const [condition, setCondition] = useState<VehicleConditionTier>("good");
  const [fullDealerHistory, setFullDealerHistory] = useState<boolean>(true);

  const [passportId, setPassportId] = useState<string>(BATTERY_PASSPORTS[1].id);
  const activePassport =
    BATTERY_PASSPORTS.find((p) => p.id === passportId) ?? BATTERY_PASSPORTS[0];

  const [selectedModuleNum, setSelectedModuleNum] = useState<number>(
    activePassport.id === "ioniq5-demo-passport" ? 17 : 1
  );

  const handlePassportSwitch = (nextId: string) => {
    setPassportId(nextId);
    setSelectedModuleNum(nextId === "ioniq5-demo-passport" ? 17 : 1);
  };

  const selectedModel =
    TRADE_IN_CATALOG.find((m) => m.id === selectedModelId) ?? TRADE_IN_CATALOG[0];

  const tradeInResult = useMemo(
    () =>
      calculateTradeInEstimate({
        model: selectedModel,
        year,
        mileageKm,
        condition,
        fullDealerHistory,
        targetNeiraOtrIdr: 418_000_000,
      }),
    [selectedModel, year, mileageKm, condition, fullDealerHistory]
  );

  const activeModule =
    activePassport.modules.find((m) => m.moduleNumber === selectedModuleNum) ??
    activePassport.modules[0];

  const healthyCount = activePassport.modules.filter((m) => m.status === "healthy").length;
  const monitorCount = activePassport.modules.filter((m) => m.status === "monitor").length;
  const replaceCount = activePassport.modules.filter((m) => m.status === "replace").length;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-10">
      <div className="border-b border-[#D8D8D8] pb-8">
        <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
          Estimasi Trade-In &amp; Bluelink Battery Health Passport
        </h1>
        <p className="mt-2.5 max-w-[68ch] text-base leading-relaxed text-[#444444]">
          Hitung estimasi nilai tukar tambah mobil lama Anda menuju Hyundai NEIRA tanpa menyerahkan data pribadi, lalu lihat cara telemetri baterai per modul Bluelink menjaga nilai jual kembali EV.
        </p>
      </div>

      {/* Part 1: Multi-Brand Trade-In Estimator (Equal-Height Columns) */}
      <section className="mt-10 grid grid-cols-1 gap-8 border-b border-[#D8D8D8] pb-12 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col lg:col-span-5">
          <h2 className="text-xl font-semibold text-[#000000]">
            Kalkulator Trade-In Multi-Merek
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#444444]">
            Cukup masukkan spesifikasi kendaraan lama. Tidak memerlukan nama, nomor ponsel, email, atau NIK.
          </p>

          <div className="mt-5 flex flex-1 flex-col justify-between space-y-5 border border-[#D8D8D8] bg-[#FFFFFF] p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="tradein-model" className="block text-sm font-semibold text-[#000000]">
                  Merek &amp; Model Saat Ini
                </label>
                <select
                  id="tradein-model"
                  value={selectedModelId}
                  onChange={(e) => setSelectedModelId(e.target.value)}
                  className="mt-1.5 min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
                >
                  {TRADE_IN_CATALOG.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.brand} {item.model} ({item.segment})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tradein-year" className="block text-sm font-semibold text-[#000000]">
                    Tahun Produksi
                  </label>
                  <select
                    id="tradein-year"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="mt-1.5 min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm tabular-nums text-[#000000]"
                  >
                    {[2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tradein-condition" className="block text-sm font-semibold text-[#000000]">
                    Kondisi Fisik
                  </label>
                  <select
                    id="tradein-condition"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as VehicleConditionTier)}
                    className="mt-1.5 min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
                  >
                    <option value="excellent">Sangat Baik (Cat orisinal)</option>
                    <option value="good">Baik (Pemakaian wajar)</option>
                    <option value="fair">Cukup (Perlu perbaikan ringan)</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm">
                  <label htmlFor="tradein-km" className="font-semibold text-[#000000]">
                    Jarak Tempuh (Odometer)
                  </label>
                  <span className="font-semibold tabular-nums text-[#002C5F]">
                    {formatNumber(mileageKm)} km
                  </span>
                </div>
                <input
                  id="tradein-km"
                  type="range"
                  min={5000}
                  max={160000}
                  step={2500}
                  value={mileageKm}
                  onChange={(e) => setMileageKm(Number(e.target.value))}
                  className="hyundai-slider mt-2.5"
                />
              </div>
            </div>

            <label className="flex min-h-[46px] cursor-pointer items-center gap-3 border border-[#D8D8D8] bg-[#F6F3F2] px-3.5 py-2.5 text-sm text-[#000000]">
              <input
                type="checkbox"
                checked={fullDealerHistory}
                onChange={(e) => setFullDealerHistory(e.target.checked)}
                className="h-4 w-4 accent-[#002C5F]"
              />
              <span>Buku servis bengkel resmi lengkap (+2,5% nilai taksiran)</span>
            </label>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 lg:col-span-7">
          <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#595959]">
              Kisaran Nilai Taksiran Trade-In
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#002C5F] sm:text-3xl">
              {formatIdr(tradeInResult.lowIdr)} - {formatIdr(tradeInResult.highIdr)}
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-[#444444]">
              Estimasi sisa dana menuju Hyundai NEIRA (acuan Rp418 jt OTR Jakarta):{" "}
              <strong className="tabular-nums text-[#000000]">
                {formatIdr(tradeInResult.estimatedNetAfterNeiraLowIdr)} -{" "}
                {formatIdr(tradeInResult.estimatedNetAfterNeiraHighIdr)}
              </strong>
            </p>

            <div className="mt-5 border-t border-[#D8D8D8] pt-4">
              <p className="text-sm font-semibold text-[#000000]">Faktor Perhitungan Taksiran</p>
              <ul className="mt-2 space-y-1.5 text-sm text-[#444444]">
                {tradeInResult.adjustmentsSummary.map((line) => (
                  <li key={line}>&bull; {line}</li>
                ))}
              </ul>
            </div>

            <div className="mt-5 border border-[#B7B7B7] bg-white p-4 text-sm leading-relaxed text-[#444444]">
              <strong className="text-[#000000]">Catatan Estimasi Indikatif:</strong> Kisaran Rupiah ini bersifat ilustratif dan tidak mengikat. Penawaran akhir mengikuti inspeksi fisik 150 titik di dealer, kelengkapan STNK/BPKB, serta kondisi pasar mobil bekas setempat.
            </div>
          </div>

          {/* Modular vs Full-Pack Replacement Proof */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="border border-[#002C5F] bg-white p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#002C5F]">
                Penggantian Baterai Modular (NEIRA / Bluelink)
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-[#000000]">
                {formatIdrMillions(BATTERY_COST_COMPARISON.modularMinIdr, 0)} -{" "}
                {formatIdrMillions(BATTERY_COST_COMPARISON.modularMaxIdr, 0)}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#444444]">
                Cukup mengganti modul yang menurun berdasarkan telemetri Bluelink tanpa mengganti sel yang masih sehat.
              </p>
            </div>

            <div className="border border-[#D8D8D8] bg-[#F2F2F2] p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#B91C1C]">
                Penggantian Satu Paket Baterai Penuh (Lama)
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-[#000000]">
                {formatIdrMillions(BATTERY_COST_COMPARISON.fullPackMinIdr, 0)} -{" "}
                {formatIdrMillions(BATTERY_COST_COMPARISON.fullPackMaxIdr, 0)}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#444444]">
                Kekhawatiran utama yang memicu {BATTERY_COST_COMPARISON.historicalIoniq5DropLabel}.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Part 2: Interactive Bluelink Battery and Service Health Passport */}
      <section className="mt-12">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="text-2xl font-semibold text-[#000000]">
              Bluelink Battery &amp; Service Health Passport
            </h2>
            <p className="mt-2 max-w-[64ch] text-base leading-relaxed text-[#444444]">
              Klik salah satu modul baterai di bawah untuk melihat State of Health (SoH), tegangan sel, suhu kerja, dan estimasi penggantian per modul.
            </p>
          </div>

          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Pilih sampel paspor baterai">
            {BATTERY_PASSPORTS.map((rec) => (
              <button
                key={rec.id}
                type="button"
                role="tab"
                aria-selected={rec.id === activePassport.id}
                onClick={() => handlePassportSwitch(rec.id)}
                className={`min-h-[44px] px-4 text-sm font-semibold transition-colors ${
                  rec.id === activePassport.id
                    ? "bg-[#444444] text-white"
                    : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
                }`}
              >
                {rec.vehicleLabel.split(" (")[0]} ({rec.moduleCount} Modul)
              </button>
            ))}
          </div>
        </div>

        {/* Passport Header Summary */}
        <div className="mt-6 grid grid-cols-1 gap-6 border border-[#D8D8D8] bg-[#FFFFFF] p-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-lg font-semibold text-[#000000]">
                {activePassport.vehicleLabel}
              </h3>
              <span className="rounded-[2px] bg-[#00AAD2] px-2.5 py-1 text-xs font-semibold text-[#000000]">
                {activePassport.rvgEligibility}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[#595959]">
              {activePassport.batteryArchitecture} &middot; {activePassport.lastTelemetrySync}
            </p>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-[#D8D8D8] py-4 sm:grid-cols-4">
              <div>
                <dt className="text-sm text-[#595959]">SoH Baterai Total</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#002C5F]">
                  {activePassport.overallSohPercent.toFixed(1).replace(".", ",")}%
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[#595959]">Odometer Terverifikasi</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                  {formatNumber(activePassport.verifiedOdometerKm)} km
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[#595959]">Modul Sehat (&ge;90%)</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums text-[#15803D]">
                  {healthyCount} / {activePassport.moduleCount}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[#595959]">Pantau / Perlu Ganti</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums text-[#B45309]">
                  {monitorCount} Pantau / {replaceCount} Ganti
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-sm leading-relaxed text-[#444444]">
              {activePassport.rvgSummaryNote}
            </p>
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-4">
            <VerificationQrBadge code={activePassport.passportCode} />
            <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#002C5F]">
                <Wrench className="h-4 w-4" aria-hidden="true" />
                <span>Diagnostik Modul #{activeModule.moduleNumber}</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm tabular-nums">
                <div>
                  <dt className="text-xs text-[#595959]">SoH Modul</dt>
                  <dd className="mt-0.5 font-semibold text-[#000000]">
                    {activeModule.sohPercent.toFixed(1).replace(".", ",")}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#595959]">Tegangan Sel</dt>
                  <dd className="mt-0.5 font-semibold text-[#000000]">{activeModule.voltageV} V</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#595959]">Suhu Termal</dt>
                  <dd className="mt-0.5 font-semibold text-[#000000]">{activeModule.tempC} &deg;C</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#595959]">Biaya 1 Modul</dt>
                  <dd className="mt-0.5 font-semibold text-[#002C5F]">
                    {formatIdrMillions(activeModule.replacementCostIdr, 0)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Interactive Per-Module Grid */}
        <div className="mt-6 border border-[#D8D8D8] bg-[#FFFFFF] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-[#000000]">
              Peta Kesehatan per Modul ({activePassport.moduleCount} Modul Servis Independen)
            </h3>
            <div className="flex flex-wrap items-center gap-4 text-sm text-[#444444]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 bg-[#15803D]" aria-hidden="true" /> Sehat (&ge;90%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 bg-[#B45309]" aria-hidden="true" /> Pantau (80-89%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 bg-[#B91C1C]" aria-hidden="true" /> Ganti (&lt;80%)
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
            {activePassport.modules.map((mod) => {
              const isSelected = mod.moduleNumber === activeModule.moduleNumber;
              const statusColor =
                mod.status === "healthy"
                  ? "border-[#15803D] bg-[#F0FDF4] text-[#15803D]"
                  : mod.status === "monitor"
                    ? "border-[#B45309] bg-[#FFFBEB] text-[#B45309]"
                    : "border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]";
              return (
                <button
                  key={mod.moduleNumber}
                  type="button"
                  onClick={() => setSelectedModuleNum(mod.moduleNumber)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[56px] flex-col items-center justify-center border p-2 text-center transition-colors ${statusColor} ${
                    isSelected ? "ring-2 ring-[#002C5F] ring-offset-1" : "hover:opacity-90"
                  }`}
                >
                  <span className="text-xs font-medium">M{mod.moduleNumber}</span>
                  <span className="text-xs font-bold tabular-nums">
                    {mod.sohPercent.toFixed(1).replace(".", ",")}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Service Logs + Capped RVG Governance (Equal Height) */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col overflow-x-auto border border-[#D8D8D8] bg-[#FFFFFF] lg:col-span-7">
            <div className="border-b border-[#D8D8D8] px-6 py-4">
              <h3 className="text-base font-semibold text-[#000000]">
                Riwayat Servis Resmi Terverifikasi
              </h3>
            </div>
            <table className="w-full min-w-[480px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8D8D8] bg-[#F2F2F2] text-xs font-semibold uppercase text-[#444444]">
                  <th className="px-5 py-3.5">Tanggal</th>
                  <th className="px-5 py-3.5">Odometer</th>
                  <th className="px-5 py-3.5">Dealer &amp; Jenis Servis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8D8D8]">
                {activePassport.serviceLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-4 font-medium tabular-nums text-[#000000]">
                      {log.date}
                    </td>
                    <td className="px-5 py-4 tabular-nums text-[#444444]">
                      {formatNumber(log.odometerKm)} km
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#000000]">{log.serviceType}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#595959]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                        {log.dealerName}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col justify-between border border-[#D8D8D8] bg-[#F6F3F2] p-6 lg:col-span-5">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#002C5F]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#000000]">
                  Ringkasan Tata Kelola Capped RVG
                </h3>
              </div>
              <dl className="mt-4 divide-y divide-[#D8D8D8] text-sm">
                {CAPPED_RVG_GOVERNANCE_RULES.map((rule) => (
                  <div key={rule.criterion} className="py-3.5 first:pt-0 last:pb-0">
                    <dt className="font-semibold text-[#000000]">{rule.criterion}</dt>
                    <dd className="mt-1 leading-relaxed text-[#444444]">{rule.requirement}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-10">
        <DisclaimerBar
          title="Catatan Simulasi Telemetri Bluelink & Taksiran Trade-In"
          body="Persentase SoH per modul, tegangan sel, kode QR verifikasi, dan riwayat servis di atas merupakan data prototipe teranonimisasi untuk mendemonstrasikan arsitektur Hyundai Bluelink Battery Health Passport. Estimasi Trade-In tidak mengikat dan memerlukan pemeriksaan fisik di dealer."
        />
      </div>
    </div>
  );
}
