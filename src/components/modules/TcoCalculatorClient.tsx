"use client";

import { Building2, Car, CheckCircle2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import {
  ENERGY_BENCHMARKS,
  REGIONAL_TAX_PROFILES,
  getCityTaxProfile,
} from "@/data/regionalTaxes";
import { VEHICLES, getVehicleById } from "@/data/vehicles";
import { calculateHcfiInstallment } from "@/lib/calculators/hcfi";
import { calculateFiveYearTco, calculateFleetComparison } from "@/lib/calculators/tco";
import { formatIdr, formatIdrMillions, formatNumber, formatPercent } from "@/lib/format";

type CalculatorMode = "retail" | "fleet";

const COMPARE_CANDIDATES = VEHICLES.filter((v) => v.id !== "neira-ev");

export function TcoCalculatorClient() {
  const searchParams = useSearchParams();
  const initialCompare = searchParams.get("compare");
  const validCompare = COMPARE_CANDIDATES.some((v) => v.id === initialCompare)
    ? (initialCompare as string)
    : "zenix-hev";

  const [mode, setMode] = useState<CalculatorMode>("retail");
  const [cityId, setCityId] = useState<string>("jakarta");
  const [rivalId, setRivalId] = useState<string>(validCompare);
  const [secondRivalId, setSecondRivalId] = useState<string>("veloz-hev");

  // Retail controls
  const [annualKm, setAnnualKm] = useState<number>(18_000);
  const [homeChargingPct, setHomeChargingPct] = useState<number>(80);
  const [dpPercent, setDpPercent] = useState<number>(25);
  const [tenorYears, setTenorYears] = useState<number>(5);

  // Fleet / B2G controls
  const [fleetSize, setFleetSize] = useState<number>(10);
  const [fleetDailyKm, setFleetDailyKm] = useState<number>(120);

  const city = getCityTaxProfile(cityId);
  const neira = getVehicleById("neira-ev");
  const rival1 = getVehicleById(rivalId);
  const rival2 = getVehicleById(secondRivalId);

  const comparedVehicles = useMemo(() => {
    const list = [neira, rival1];
    if (rival2.id !== rival1.id && rival2.id !== neira.id) {
      list.push(rival2);
    }
    return list;
  }, [neira, rival1, rival2]);

  const effectiveAnnualKm = mode === "retail" ? annualKm : fleetDailyKm * 300;
  const homeShare = homeChargingPct / 100;

  const tcoResults = useMemo(
    () =>
      comparedVehicles.map((vehicle) => ({
        vehicle,
        tco: calculateFiveYearTco({
          vehicle,
          city,
          annualKm: effectiveAnnualKm,
          homeChargingShare: homeShare,
        }),
      })),
    [comparedVehicles, city, effectiveAnnualKm, homeShare]
  );

  const neiraResult = tcoResults[0];
  const primaryRivalResult = tcoResults[1];

  const fiveYearDeltaVsPrimary =
    primaryRivalResult.tco.fiveYearTotalCostIdr - neiraResult.tco.fiveYearTotalCostIdr;

  const hcfiNeira = useMemo(
    () =>
      calculateHcfiInstallment({
        otrPriceIdr: neira.otrJakarta,
        downPaymentPercent: dpPercent,
        tenorYears,
      }),
    [neira.otrJakarta, dpPercent, tenorYears]
  );

  const hcfiRival = useMemo(
    () =>
      calculateHcfiInstallment({
        otrPriceIdr: rival1.otrJakarta,
        downPaymentPercent: dpPercent,
        tenorYears,
      }),
    [rival1.otrJakarta, dpPercent, tenorYears]
  );

  const fleetSummary = useMemo(
    () =>
      calculateFleetComparison(
        neira,
        rival1,
        city,
        fleetSize,
        fleetDailyKm,
        homeShare
      ),
    [neira, rival1, city, fleetSize, fleetDailyKm, homeShare]
  );

  const chartData = useMemo(
    () =>
      tcoResults.map(({ vehicle, tco }) => ({
        name: vehicle.name.replace("Hyundai ", "").replace("Toyota ", ""),
        "Harga Mobil (Ex-Tax)": Math.round(tco.purchasePriceIdr / 1_000_000),
        "Pajak & Opsen 5 Thn": Math.round(tco.taxes.fiveYearTotalTaxAndAdminIdr / 1_000_000),
        "Energi 5 Thn": Math.round(tco.fiveYearEnergyIdr / 1_000_000),
        "Servis 5 Thn": Math.round(tco.fiveYearMaintenanceIdr / 1_000_000),
      })),
    [tcoResults]
  );

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-10">
      {/* Page Header & Mode Switch */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#D8D8D8] pb-8 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
            Kalkulator TCO 5 Tahun &amp; Pajak Daerah
          </h1>
          <p className="mt-2.5 max-w-[64ch] text-base leading-relaxed text-[#444444]">
            Hitung simulasi PKB, BBNKB, dan opsen 66% (UU HKPD) di enam kota Indonesia, lalu bandingkan biaya listrik terhadap Pertamax beserta estimasi cicilan HCFI.
          </p>
        </div>

        <div className="flex shrink-0 gap-1" role="tablist" aria-label="Mode kalkulator">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "retail"}
            onClick={() => setMode("retail")}
            className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap px-5 text-sm font-semibold transition-colors ${
              mode === "retail"
                ? "bg-[#444444] text-white"
                : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
            }`}
          >
            <Car className="h-4 w-4" aria-hidden="true" />
            Keluarga (Retail)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "fleet"}
            onClick={() => setMode("fleet")}
            className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap px-5 text-sm font-semibold transition-colors ${
              mode === "fleet"
                ? "bg-[#444444] text-white"
                : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
            }`}
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Pengadaan Fleet / B2G
          </button>
        </div>
      </div>

      {/* Main Split: Equal-Height Aligned 12-Col Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left Controls Column */}
        <div className="flex flex-col gap-6 lg:col-span-4">
          {/* City & Tax Jurisdiction */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-6">
            <label
              htmlFor="city-select"
              className="block text-sm font-semibold text-[#000000]"
            >
              Kota &amp; Provinsi Registrasi STNK
            </label>
            <select
              id="city-select"
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="mt-2 min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
            >
              {REGIONAL_TAX_PROFILES.map((c) => (
                <option key={c.cityId} value={c.cityId}>
                  {c.cityName} ({c.provinceName})
                </option>
              ))}
            </select>

            <div className="mt-4 bg-[#F6F3F2] p-4 text-sm text-[#444444]">
              <p className="font-semibold text-[#002C5F]">{city.legalBasis}</p>
              <dl className="mt-3 grid grid-cols-2 gap-3 tabular-nums">
                <div>
                  <dt className="text-xs text-[#595959]">PKB Efektif ICE/HEV</dt>
                  <dd className="mt-0.5 font-semibold text-[#000000]">
                    {formatPercent(city.pkbBaseRate * (1 + city.opsenRate))} / thn
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#595959]">BBNKB Efektif ICE/HEV</dt>
                  <dd className="mt-0.5 font-semibold text-[#000000]">
                    {formatPercent(city.bbnkbBaseRate * (1 + city.opsenRate))}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#595959]">Opsen Kab./Kota</dt>
                  <dd className="mt-0.5 font-semibold text-[#000000]">
                    {city.opsenRate > 0 ? "+66% dari pokok" : "0% (Khusus DKI)"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#595959]">Pajak Pure BEV</dt>
                  <dd className="mt-0.5 font-semibold text-[#15803D]">0% PKB &amp; BBNKB</dd>
                </div>
              </dl>
              <p className="mt-3 text-sm leading-relaxed text-[#444444]">{city.regionalNote}</p>
            </div>
          </section>

          {/* Vehicles & Usage */}
          <section
            className={`space-y-5 border border-[#D8D8D8] bg-[#FFFFFF] p-6 ${
              mode === "fleet" ? "flex flex-1 flex-col justify-between" : ""
            }`}
          >
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold text-[#000000]">Kendaraan Pembanding</h2>
                <p className="mt-1 text-sm text-[#444444]">
                  Acuan utama: <strong className="text-[#002C5F]">Hyundai NEIRA EV (Rp418 jt)</strong>
                </p>

                <div className="mt-3.5 space-y-3.5">
                  <div>
                    <label htmlFor="rival-1" className="block text-sm font-medium text-[#000000]">
                      Pembanding Utama
                    </label>
                    <select
                      id="rival-1"
                      value={rivalId}
                      onChange={(e) => setRivalId(e.target.value)}
                      className="mt-1.5 min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
                    >
                      {COMPARE_CANDIDATES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.powertrain} - {formatIdrMillions(v.otrJakarta, 0)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="rival-2" className="block text-sm font-medium text-[#000000]">
                      Pembanding Tambahan
                    </label>
                    <select
                      id="rival-2"
                      value={secondRivalId}
                      onChange={(e) => setSecondRivalId(e.target.value)}
                      className="mt-1.5 min-h-[46px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
                    >
                      {COMPARE_CANDIDATES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.powertrain} - {formatIdrMillions(v.otrJakarta, 0)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {mode === "retail" ? (
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <label htmlFor="annual-km" className="font-semibold text-[#000000]">
                      Jarak Tempuh Tahunan
                    </label>
                    <span className="font-semibold tabular-nums text-[#002C5F]">
                      {formatNumber(annualKm)} km / thn
                    </span>
                  </div>
                  <input
                    id="annual-km"
                    type="range"
                    min={8000}
                    max={40000}
                    step={1000}
                    value={annualKm}
                    onChange={(e) => setAnnualKm(Number(e.target.value))}
                    className="hyundai-slider mt-2.5"
                  />
                  <div className="mt-1.5 flex justify-between text-xs tabular-nums text-[#595959]">
                    <span>8.000 km (~22 km/hari)</span>
                    <span>40.000 km (~110 km/hari)</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="fleet-size" className="font-semibold text-[#000000]">
                        Jumlah Armada (Unit)
                      </label>
                      <span className="font-semibold tabular-nums text-[#002C5F]">
                        {fleetSize} unit
                      </span>
                    </div>
                    <input
                      id="fleet-size"
                      type="range"
                      min={1}
                      max={100}
                      step={1}
                      value={fleetSize}
                      onChange={(e) => setFleetSize(Number(e.target.value))}
                      className="hyundai-slider mt-2.5"
                    />
                    <div className="mt-1.5 flex justify-between text-xs tabular-nums text-[#595959]">
                      <span>1 unit</span>
                      <span>100 unit</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <label htmlFor="fleet-daily-km" className="font-semibold text-[#000000]">
                        Utilisasi Harian per Unit (300 hari/thn)
                      </label>
                      <span className="font-semibold tabular-nums text-[#002C5F]">
                        {fleetDailyKm} km / hari
                      </span>
                    </div>
                    <input
                      id="fleet-daily-km"
                      type="range"
                      min={50}
                      max={250}
                      step={10}
                      value={fleetDailyKm}
                      onChange={(e) => setFleetDailyKm(Number(e.target.value))}
                      className="hyundai-slider mt-2.5"
                    />
                    <div className="mt-1.5 flex justify-between text-xs tabular-nums text-[#595959]">
                      <span>50 km/hari</span>
                      <span>250 km/hari</span>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="home-charge" className="font-semibold text-[#000000]">
                    Porsi Cas Rumah / Depot
                  </label>
                  <span className="font-semibold tabular-nums text-[#002C5F]">
                    {homeChargingPct}% Rumah / {100 - homeChargingPct}% SPKLU
                  </span>
                </div>
                <input
                  id="home-charge"
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={homeChargingPct}
                  onChange={(e) => setHomeChargingPct(Number(e.target.value))}
                  className="hyundai-slider mt-2.5"
                />
                <p className="mt-2 text-xs leading-relaxed tabular-nums text-[#595959]">
                  PLN R-2/R-3: Rp1.699,53/kWh &middot; SPKLU: Rp2.466/kWh &middot; Pertamax (
                  {city.cityName}): {formatIdr(city.pertamaxPriceIdr)}/L
                </p>
              </div>
            </div>
          </section>

          {/* HCFI Retail Installment Preview (flex-1 keeps bottom edge strictly flush with right column!) */}
          {mode === "retail" && (
            <section className="flex flex-1 flex-col justify-between border border-[#D8D8D8] bg-[#F6F3F2] p-6">
              <div>
                <h2 className="text-base font-semibold text-[#000000]">
                  Simulasi Cicilan Bulanan HCFI
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[#444444]">
                  Estimasi cicilan flat-rate Hyundai Capital Finance Indonesia.
                </p>

                <div className="mt-5 space-y-4">
                  <div>
                    <div className="flex justify-between text-sm">
                      <label htmlFor="dp-slider" className="font-medium text-[#000000]">
                        Down Payment (DP)
                      </label>
                      <span className="font-semibold tabular-nums text-[#002C5F]">{dpPercent}%</span>
                    </div>
                    <input
                      id="dp-slider"
                      type="range"
                      min={20}
                      max={50}
                      step={5}
                      value={dpPercent}
                      onChange={(e) => setDpPercent(Number(e.target.value))}
                      className="hyundai-slider mt-2"
                    />
                  </div>

                  <div>
                    <span className="block text-sm font-medium text-[#000000]">Tenor (Tahun)</span>
                    <div className="mt-2 grid grid-cols-5 gap-1.5">
                      {[1, 2, 3, 4, 5].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setTenorYears(yr)}
                          className={`min-h-[40px] text-sm font-semibold tabular-nums transition-colors ${
                            tenorYears === yr
                              ? "bg-[#002C5F] text-white"
                              : "border border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F2F2F2]"
                          }`}
                        >
                          {yr} Thn
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-[#D8D8D8] pt-4 text-sm">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[#444444]">Cicilan NEIRA ({tenorYears * 12} bln)</span>
                  <span className="text-base font-bold tabular-nums text-[#002C5F]">
                    {formatIdr(hcfiNeira.monthlyInstallmentIdr)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[#444444]">Down Payment NEIRA</span>
                  <span className="font-semibold tabular-nums text-[#000000]">
                    {formatIdr(hcfiNeira.downPaymentIdr)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2 border-t border-[#D8D8D8] pt-2.5">
                  <span className="text-[#595959]">Cicilan {rival1.name}</span>
                  <span className="font-semibold tabular-nums text-[#444444]">
                    {formatIdr(hcfiRival.monthlyInstallmentIdr)}
                  </span>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right Live Output Column (flex-col so bottom table stretches flush with left column!) */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Top Headline KPI Callout Strip */}
          {mode === "retail" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
                <p className="text-sm font-medium text-[#595959]">
                  TCO 5 Tahun NEIRA ({city.cityName})
                </p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-[#002C5F]">
                  {formatIdrMillions(neiraResult.tco.fiveYearTotalCostIdr, 1)}
                </p>
                <p className="mt-1.5 text-sm tabular-nums text-[#444444]">
                  {formatIdr(neiraResult.tco.costPerKmIdr)}/km ({formatNumber(effectiveAnnualKm * 5)} km)
                </p>
              </div>

              <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-5">
                <p className="text-sm font-medium text-[#595959]">
                  Hemat 5 Thn vs {rival1.name.replace("Toyota ", "").replace("Hyundai ", "")}
                </p>
                <p
                  className={`mt-2 text-2xl font-semibold tabular-nums ${
                    fiveYearDeltaVsPrimary >= 0 ? "text-[#15803D]" : "text-[#B45309]"
                  }`}
                >
                  {fiveYearDeltaVsPrimary >= 0 ? "+" : ""}
                  {formatIdrMillions(fiveYearDeltaVsPrimary, 1)}
                </p>
                <p className="mt-1.5 text-sm tabular-nums text-[#444444]">
                  Hemat pajak &amp; opsen:{" "}
                  {formatIdrMillions(
                    primaryRivalResult.tco.taxes.fiveYearTotalTaxAndAdminIdr -
                      neiraResult.tco.taxes.fiveYearTotalTaxAndAdminIdr,
                    1
                  )}
                </p>
              </div>

              <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
                <p className="text-sm font-medium text-[#595959]">
                  Biaya Energi 5 Tahun (NEIRA)
                </p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-[#000000]">
                  {formatIdrMillions(neiraResult.tco.fiveYearEnergyIdr, 1)}
                </p>
                <p className="mt-1.5 text-sm tabular-nums text-[#444444]">
                  vs {formatIdrMillions(primaryRivalResult.tco.fiveYearEnergyIdr, 1)} ({rival1.powertrain})
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
                  <p className="text-sm font-medium text-[#595959]">
                    Total Hemat Armada 5 Thn ({fleetSummary.fleetSize} unit)
                  </p>
                  <p
                    className={`mt-2 text-2xl font-semibold tabular-nums ${
                      fleetSummary.totalFiveYearSavingsIdr >= 0
                        ? "text-[#15803D]"
                        : "text-[#B45309]"
                    }`}
                  >
                    {formatIdrMillions(fleetSummary.totalFiveYearSavingsIdr, 1)}
                  </p>
                  <p className="mt-1.5 text-sm tabular-nums text-[#444444]">
                    vs {rival1.name} ({formatNumber(fleetSummary.annualKmPerUnit)} km/unit/thn)
                  </p>
                </div>

                <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-5">
                  <p className="text-sm font-medium text-[#595959]">Biaya per Kilometer (TCO/km)</p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[#002C5F]">
                    {formatIdr(fleetSummary.neiraCostPerKmIdr)}/km
                  </p>
                  <p className="mt-1.5 text-sm tabular-nums text-[#444444]">
                    vs {formatIdr(fleetSummary.baselineCostPerKmIdr)}/km ({rival1.powertrain})
                  </p>
                </div>

                <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
                  <p className="text-sm font-medium text-[#595959]">Estimasi Payback Armada</p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[#000000]">
                    {fleetSummary.estimatedPaybackYears === null
                      ? "Tidak Tercapai"
                      : fleetSummary.estimatedPaybackYears === 0
                        ? "Langsung (Thn 1)"
                        : `${fleetSummary.estimatedPaybackYears} Tahun`}
                  </p>
                  <p className="mt-1.5 text-sm tabular-nums text-[#444444]">
                    Nilai pengadaan: {formatIdrMillions(fleetSummary.procurementValueIdr, 0)}
                  </p>
                </div>
              </div>

              {/* Perpres 46/2025 B2G Note */}
              <div className="border border-[#002C5F] bg-[#F6F3F2] p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#002C5F]" aria-hidden="true" />
                  <div className="text-sm">
                    <p className="font-semibold text-[#000000]">
                      Catatan Pengadaan Pemerintah B2G (Perpres 46/2025)
                    </p>
                    <p className="mt-1 leading-relaxed text-[#444444]">
                      {fleetSummary.qualifiesForPerpres46Threshold
                        ? `Pengadaan ${fleetSummary.fleetSize} unit (${formatIdrMillions(
                            fleetSummary.procurementValueIdr,
                            0
                          )}) melampaui batas Rp1 miliar sehingga memenuhi ambang batas tender B2G yang dapat memberikan preferensi harga hingga 25% bagi EV bersertifikat TKDN.`
                        : `Naikkan jumlah armada minimal 3 unit (> Rp1 miliar) untuk melihat kelayakan preferensi harga tender B2G Perpres 46/2025.`}
                    </p>
                    <p className="mt-1.5 text-xs text-[#595959]">
                      Catatan integritas data: {neira.tkdnClaimLabel}.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stacked Bar Chart */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#000000]">
                Komposisi Biaya Kepemilikan 5 Tahun (Rp Juta)
              </h2>
              <span className="text-sm tabular-nums text-[#595959]">
                {city.cityName} &middot; {formatNumber(effectiveAnnualKm)} km/thn
              </span>
            </div>

            <div className="mt-5 h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#000000", fontSize: 12, fontWeight: 600 }}
                    axisLine={{ stroke: "#B7B7B7" }}
                  />
                  <YAxis
                    tick={{ fill: "#444444", fontSize: 12 }}
                    axisLine={{ stroke: "#B7B7B7" }}
                    tickFormatter={(val: number) => `${val} jt`}
                  />
                  <Tooltip
                    formatter={(value) => [`Rp${Number(value).toLocaleString("id-ID")} jt`, ""]}
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #D8D8D8",
                      borderRadius: "4px",
                      fontSize: "14px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                  <Bar dataKey="Harga Mobil (Ex-Tax)" stackId="a" fill="#002C5F" />
                  <Bar dataKey="Pajak & Opsen 5 Thn" stackId="a" fill="#00AAD2" />
                  <Bar dataKey="Energi 5 Thn" stackId="a" fill="#444444" />
                  <Bar dataKey="Servis 5 Thn" stackId="a" fill="#B7B7B7" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Detailed Financial Table (flex-1 + justify-between makes bottom border flush with left HCFI card!) */}
          <section className="flex flex-1 flex-col justify-between overflow-x-auto border border-[#D8D8D8] bg-[#FFFFFF]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8D8D8] bg-[#F2F2F2] text-xs font-semibold uppercase tracking-wide text-[#444444]">
                  <th className="px-5 py-4">Komponen Biaya 5 Tahun ({city.cityName})</th>
                  {tcoResults.map(({ vehicle }) => (
                    <th key={vehicle.id} className="px-5 py-4 text-right">
                      {vehicle.name.replace("Hyundai ", "").replace("Toyota ", "")} ({vehicle.powertrain})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8D8D8] tabular-nums">
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[#000000]">
                    Harga Dasar Mobil (Ex-Tax)
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-5 py-3.5 text-right text-[#444444]">
                      {formatIdr(tco.purchasePriceIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[#000000]">
                    BBNKB Tahun 1 + Opsen 66%
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-5 py-3.5 text-right text-[#444444]">
                      {formatIdr(tco.taxes.bbnkbTotalIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[#000000]">
                    PKB 5 Tahun + Opsen 66%
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-5 py-3.5 text-right text-[#444444]">
                      {formatIdr(tco.taxes.fiveYearPkbTotalIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[#000000]">
                    SWDKLLJ &amp; Admin STNK 5 Tahun
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-5 py-3.5 text-right text-[#444444]">
                      {formatIdr(tco.taxes.fiveYearSwdklljAndAdminIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[#000000]">
                    Biaya Energi 5 Tahun (PLN / Pertamax)
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-5 py-3.5 text-right text-[#444444]">
                      {formatIdr(tco.fiveYearEnergyIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[#000000]">
                    Servis Berkala 5 Tahun
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-5 py-3.5 text-right text-[#444444]">
                      {formatIdr(tco.fiveYearMaintenanceIdr)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-[#F6F3F2] font-semibold">
                  <td className="px-5 py-4 text-[#000000]">Total Biaya Kepemilikan 5 Tahun</td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td
                      key={vehicle.id}
                      className={`px-5 py-4 text-right ${
                        vehicle.id === "neira-ev" ? "text-[#002C5F]" : "text-[#000000]"
                      }`}
                    >
                      {formatIdr(tco.fiveYearTotalCostIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-medium text-[#595959]">Biaya Efektif per km</td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-5 py-3.5 text-right font-semibold text-[#000000]">
                      {formatIdr(tco.costPerKmIdr)} / km
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D8D8D8] bg-[#F6F3F2] px-5 py-3.5 text-sm text-[#444444]">
              <span>
                Ringkasan {city.cityName}: NEIRA{" "}
                <strong className="text-[#002C5F]">
                  {fiveYearDeltaVsPrimary >= 0 ? "lebih hemat" : "selisih"}{" "}
                  {formatIdrMillions(Math.abs(fiveYearDeltaVsPrimary), 1)}
                </strong>{" "}
                dalam 5 tahun dibanding {rival1.name}.
              </span>
              <span className="text-xs font-semibold tabular-nums text-[#595959]">
                Total jarak: {formatNumber(effectiveAnnualKm * 5)} km
              </span>
            </div>
          </section>
        </div>
      </div>

      <div className="mt-10">
        <DisclaimerBar
          title="Asumsi Regulasi Pajak & Simulasi TCO"
          body={`${ENERGY_BENCHMARKS.sourceNote} Pembebasan pajak daerah BEV (0% PKB dan 0% BBNKB sesuai UU HKPD) menggunakan dasar regulasi 2026; keberlanjutan tahun 2027 bergantung pada Perda tiap provinsi. Simulasi cicilan bulanan HCFI bersifat ilustratif dan bukan persetujuan kredit mengikat.`}
        />
      </div>
    </div>
  );
}
