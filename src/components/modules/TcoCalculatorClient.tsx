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
import { formatIdr, formatIdrMillions, formatPercent } from "@/lib/format";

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
        "Ex-Tax Vehicle": Math.round(tco.purchasePriceIdr / 1_000_000),
        "5-Yr Tax & Opsen": Math.round(tco.taxes.fiveYearTotalTaxAndAdminIdr / 1_000_000),
        "5-Yr Energy": Math.round(tco.fiveYearEnergyIdr / 1_000_000),
        "5-Yr Service": Math.round(tco.fiveYearMaintenanceIdr / 1_000_000),
      })),
    [tcoResults]
  );

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-10">
      {/* Page Header & Mode Switch */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#D8D8D8] pb-8 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
            5-Year Regional TCO and Tax Calculator
          </h1>
          <p className="mt-2 max-w-[64ch] text-base leading-relaxed text-[#444444]">
            Model exact Indonesian regional PKB, BBNKB, and 66% regency/city opsen (UU HKPD) alongside electricity vs Pertamax energy costs and HCFI retail installments.
          </p>
        </div>

        <div className="flex gap-1" role="tablist" aria-label="Calculator mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "retail"}
            onClick={() => setMode("retail")}
            className={`inline-flex min-h-[44px] items-center gap-2 px-5 text-sm font-semibold transition-colors ${
              mode === "retail"
                ? "bg-[#444444] text-white"
                : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
            }`}
          >
            <Car className="h-4 w-4" aria-hidden="true" />
            Retail Family
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "fleet"}
            onClick={() => setMode("fleet")}
            className={`inline-flex min-h-[44px] items-center gap-2 px-5 text-sm font-semibold transition-colors ${
              mode === "fleet"
                ? "bg-[#444444] text-white"
                : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
            }`}
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Fleet / B2G Procurement
          </button>
        </div>
      </div>

      {/* Main Split: Left 4 cols inputs, Right 8 cols live charts & tables */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-6 lg:col-span-4">
          {/* City & Tax Jurisdiction */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
            <label
              htmlFor="city-select"
              className="block text-sm font-semibold text-[#000000]"
            >
              Registration City &amp; Province
            </label>
            <select
              id="city-select"
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
            >
              {REGIONAL_TAX_PROFILES.map((c) => (
                <option key={c.cityId} value={c.cityId}>
                  {c.cityName} ({c.provinceName})
                </option>
              ))}
            </select>

            <div className="mt-4 bg-[#F6F3F2] p-3 text-xs text-[#444444]">
              <p className="font-semibold text-[#002C5F]">{city.legalBasis}</p>
              <dl className="mt-2 grid grid-cols-2 gap-2 tabular-nums">
                <div>
                  <dt className="text-[#595959]">ICE/HEV Eff. PKB</dt>
                  <dd className="font-semibold text-[#000000]">
                    {formatPercent(city.pkbBaseRate * (1 + city.opsenRate))} / yr
                  </dd>
                </div>
                <div>
                  <dt className="text-[#595959]">ICE/HEV Eff. BBNKB</dt>
                  <dd className="font-semibold text-[#000000]">
                    {formatPercent(city.bbnkbBaseRate * (1 + city.opsenRate))}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#595959]">Regency Opsen</dt>
                  <dd className="font-semibold text-[#000000]">
                    {city.opsenRate > 0 ? "+66% on base tax" : "0% (DKI single-tier)"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#595959]">Pure BEV Tax</dt>
                  <dd className="font-semibold text-[#15803D]">0% PKB &amp; BBNKB</dd>
                </div>
              </dl>
              <p className="mt-2 leading-relaxed text-[#595959]">{city.regionalNote}</p>
            </div>
          </section>

          {/* Vehicles & Usage */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-5 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-[#000000]">Comparison Vehicles</h2>
              <p className="mt-1 text-xs text-[#595959]">
                Baseline anchor: <strong className="text-[#002C5F]">Hyundai NEIRA EV (Rp418M midpoint)</strong>
              </p>

              <div className="mt-3 space-y-3">
                <div>
                  <label htmlFor="rival-1" className="block text-xs font-medium text-[#444444]">
                    Primary Comparison Model
                  </label>
                  <select
                    id="rival-1"
                    value={rivalId}
                    onChange={(e) => setRivalId(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
                  >
                    {COMPARE_CANDIDATES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.powertrain} - {formatIdrMillions(v.otrJakarta, 0)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="rival-2" className="block text-xs font-medium text-[#444444]">
                    Third Reference Model
                  </label>
                  <select
                    id="rival-2"
                    value={secondRivalId}
                    onChange={(e) => setSecondRivalId(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-[2px] border border-[#B7B7B7] bg-white px-3 text-sm text-[#000000]"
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
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="annual-km" className="font-semibold text-[#000000]">
                    Annual Driving Distance
                  </label>
                  <span className="font-semibold tabular-nums text-[#002C5F]">
                    {annualKm.toLocaleString("en-US")} km / yr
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
                  className="hyundai-slider mt-2"
                />
                <div className="mt-1 flex justify-between text-xs tabular-nums text-[#595959]">
                  <span>8,000 km (~22 km/day)</span>
                  <span>40,000 km (~110 km/day)</span>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="fleet-size" className="font-semibold text-[#000000]">
                      Fleet Size (Units)
                    </label>
                    <span className="font-semibold tabular-nums text-[#002C5F]">
                      {fleetSize} units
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
                    className="hyundai-slider mt-2"
                  />
                  <div className="mt-1 flex justify-between text-xs tabular-nums text-[#595959]">
                    <span>1 unit</span>
                    <span>100 units</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="fleet-daily-km" className="font-semibold text-[#000000]">
                      Daily Utilization per Unit (300 days/yr)
                    </label>
                    <span className="font-semibold tabular-nums text-[#002C5F]">
                      {fleetDailyKm} km / day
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
                    className="hyundai-slider mt-2"
                  />
                  <div className="mt-1 flex justify-between text-xs tabular-nums text-[#595959]">
                    <span>50 km/day</span>
                    <span>250 km/day</span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="home-charge" className="font-semibold text-[#000000]">
                  EV Home / Depot Charging Share
                </label>
                <span className="font-semibold tabular-nums text-[#002C5F]">
                  {homeChargingPct}% Home / {100 - homeChargingPct}% SPKLU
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
                className="hyundai-slider mt-2"
              />
              <p className="mt-1 text-xs tabular-nums text-[#595959]">
                PLN R-2/R-3: Rp{ENERGY_BENCHMARKS.plnHomeR2R3IdrPerKwh}/kWh | SPKLU: Rp
                {ENERGY_BENCHMARKS.plnSpkluIdrPerKwh}/kWh | Pertamax ({city.cityName}):{" "}
                {formatIdr(city.pertamaxPriceIdr)}/L
              </p>
            </div>
          </section>

          {/* HCFI Retail Installment Preview (Retail mode) */}
          {mode === "retail" && (
            <section className="border border-[#D8D8D8] bg-[#F6F3F2] p-5">
              <h2 className="text-sm font-semibold text-[#000000]">
                HCFI Monthly Installment Preview
              </h2>
              <p className="mt-1 text-xs text-[#595959]">
                Illustrative Hyundai Capital Finance Indonesia flat-rate installment simulation.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <div className="flex justify-between text-xs">
                    <label htmlFor="dp-slider" className="font-medium text-[#444444]">
                      Down Payment (DP)
                    </label>
                    <span className="font-semibold tabular-nums text-[#000000]">{dpPercent}%</span>
                  </div>
                  <input
                    id="dp-slider"
                    type="range"
                    min={20}
                    max={50}
                    step={5}
                    value={dpPercent}
                    onChange={(e) => setDpPercent(Number(e.target.value))}
                    className="hyundai-slider mt-1.5"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#444444]">Tenor (Years)</span>
                  <div className="mt-1.5 grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5].map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setTenorYears(yr)}
                        className={`min-h-[38px] text-xs font-semibold tabular-nums transition-colors ${
                          tenorYears === yr
                            ? "bg-[#002C5F] text-white"
                            : "border border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F2F2F2]"
                        }`}
                      >
                        {yr}Y
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#D8D8D8] pt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#444444]">NEIRA Monthly ({tenorYears * 12} mo)</span>
                    <span className="text-sm font-bold tabular-nums text-[#002C5F]">
                      {formatIdr(hcfiNeira.monthlyInstallmentIdr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#444444]">NEIRA Down Payment</span>
                    <span className="font-semibold tabular-nums text-[#000000]">
                      {formatIdr(hcfiNeira.downPaymentIdr)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#D8D8D8] pt-2">
                    <span className="text-[#595959]">{rival1.name} Monthly</span>
                    <span className="font-semibold tabular-nums text-[#444444]">
                      {formatIdr(hcfiRival.monthlyInstallmentIdr)}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Right Live Output Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Top Headline KPI Callout Strip */}
          {mode === "retail" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
                <p className="text-xs font-medium text-[#595959]">
                  NEIRA 5-Year TCO ({city.cityName})
                </p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-[#002C5F]">
                  {formatIdrMillions(neiraResult.tco.fiveYearTotalCostIdr, 1)}
                </p>
                <p className="mt-1 text-xs tabular-nums text-[#444444]">
                  {formatIdr(neiraResult.tco.costPerKmIdr)} / km over{" "}
                  {(effectiveAnnualKm * 5).toLocaleString("en-US")} km
                </p>
              </div>

              <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-5">
                <p className="text-xs font-medium text-[#595959]">
                  5-Year Savings vs {rival1.name.replace("Toyota ", "").replace("Hyundai ", "")}
                </p>
                <p
                  className={`mt-2 text-2xl font-semibold tabular-nums ${
                    fiveYearDeltaVsPrimary >= 0 ? "text-[#15803D]" : "text-[#B45309]"
                  }`}
                >
                  {fiveYearDeltaVsPrimary >= 0 ? "+" : ""}
                  {formatIdrMillions(fiveYearDeltaVsPrimary, 1)}
                </p>
                <p className="mt-1 text-xs tabular-nums text-[#444444]">
                  Tax &amp; Opsen saved:{" "}
                  {formatIdrMillions(
                    primaryRivalResult.tco.taxes.fiveYearTotalTaxAndAdminIdr -
                      neiraResult.tco.taxes.fiveYearTotalTaxAndAdminIdr,
                    1
                  )}
                </p>
              </div>

              <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
                <p className="text-xs font-medium text-[#595959]">
                  5-Year Energy Outlay (NEIRA vs Rival)
                </p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-[#000000]">
                  {formatIdrMillions(neiraResult.tco.fiveYearEnergyIdr, 1)}
                </p>
                <p className="mt-1 text-xs tabular-nums text-[#595959]">
                  vs {formatIdrMillions(primaryRivalResult.tco.fiveYearEnergyIdr, 1)} ({rival1.powertrain})
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
                  <p className="text-xs font-medium text-[#595959]">
                    Total Fleet 5-Year Savings ({fleetSummary.fleetSize} units)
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
                  <p className="mt-1 text-xs tabular-nums text-[#444444]">
                    vs {rival1.name} ({fleetSummary.annualKmPerUnit.toLocaleString("en-US")} km/unit/yr)
                  </p>
                </div>

                <div className="border border-[#D8D8D8] bg-[#F6F3F2] p-5">
                  <p className="text-xs font-medium text-[#595959]">Cost per Kilometer (TCO/km)</p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[#002C5F]">
                    {formatIdr(fleetSummary.neiraCostPerKmIdr)}/km
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-[#444444]">
                    vs {formatIdr(fleetSummary.baselineCostPerKmIdr)}/km ({rival1.powertrain})
                  </p>
                </div>

                <div className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
                  <p className="text-xs font-medium text-[#595959]">Estimated Fleet Payback</p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[#000000]">
                    {fleetSummary.estimatedPaybackYears === null
                      ? "N/A"
                      : fleetSummary.estimatedPaybackYears === 0
                        ? "Immediate (Yr 1)"
                        : `${fleetSummary.estimatedPaybackYears} Years`}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-[#595959]">
                    Procurement value: {formatIdrMillions(fleetSummary.procurementValueIdr, 0)}
                  </p>
                </div>
              </div>

              {/* Perpres 46/2025 B2G Note */}
              <div className="border border-[#002C5F] bg-[#F6F3F2] p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#002C5F]" aria-hidden="true" />
                  <div className="text-sm">
                    <p className="font-semibold text-[#000000]">
                      B2G Government Procurement Note (Perpres 46/2025)
                    </p>
                    <p className="mt-1 leading-relaxed text-[#444444]">
                      {fleetSummary.qualifiesForPerpres46Threshold
                        ? `This ${fleetSummary.fleetSize}-unit tender (${formatIdrMillions(
                            fleetSummary.procurementValueIdr,
                            0
                          )}) exceeds the Rp1 billion threshold where Indonesian B2G tenders can grant up to 25% price preference to TKDN-certified EVs.`
                        : `Increase fleet size to 3+ units (> Rp1 billion tender value) to inspect Perpres 46/2025 B2G price preference eligibility.`}
                    </p>
                    <p className="mt-1.5 text-xs text-[#595959]">
                      Data integrity note: {neira.tkdnClaimLabel}.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stacked Bar Chart */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#000000]">
                5-Year Cost Structure Breakdown (Rp Millions)
              </h2>
              <span className="text-xs tabular-nums text-[#595959]">
                {city.cityName} &middot; {effectiveAnnualKm.toLocaleString("en-US")} km/yr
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
                    tickFormatter={(val: number) => `${val}M`}
                  />
                  <Tooltip
                    formatter={(value) => [`Rp${Number(value).toLocaleString("id-ID")}M`, ""]}
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #D8D8D8",
                      borderRadius: "4px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                  <Bar dataKey="Ex-Tax Vehicle" stackId="a" fill="#002C5F" />
                  <Bar dataKey="5-Yr Tax & Opsen" stackId="a" fill="#00AAD2" />
                  <Bar dataKey="5-Yr Energy" stackId="a" fill="#444444" />
                  <Bar dataKey="5-Yr Service" stackId="a" fill="#B7B7B7" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Detailed Financial Table */}
          <section className="overflow-x-auto border border-[#D8D8D8] bg-[#FFFFFF]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8D8D8] bg-[#F2F2F2] text-xs font-semibold uppercase tracking-wide text-[#444444]">
                  <th className="px-4 py-3.5">5-Year Cost Component ({city.cityName})</th>
                  {tcoResults.map(({ vehicle }) => (
                    <th key={vehicle.id} className="px-4 py-3.5 text-right">
                      {vehicle.name.replace("Hyundai ", "").replace("Toyota ", "")} ({vehicle.powertrain})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8D8D8] tabular-nums">
                <tr>
                  <td className="px-4 py-3 font-medium text-[#000000]">
                    Base Ex-Tax Vehicle Price
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-4 py-3 text-right text-[#444444]">
                      {formatIdr(tco.purchasePriceIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#000000]">
                    Year-1 BBNKB + 66% Opsen
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-4 py-3 text-right text-[#444444]">
                      {formatIdr(tco.taxes.bbnkbTotalIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#000000]">
                    5-Year PKB + 66% Opsen
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-4 py-3 text-right text-[#444444]">
                      {formatIdr(tco.taxes.fiveYearPkbTotalIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#000000]">
                    5-Year SWDKLLJ &amp; STNK Admin
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-4 py-3 text-right text-[#444444]">
                      {formatIdr(tco.taxes.fiveYearSwdklljAndAdminIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#000000]">
                    5-Year Energy (PLN / Pertamax)
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-4 py-3 text-right text-[#444444]">
                      {formatIdr(tco.fiveYearEnergyIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#000000]">
                    5-Year Periodic Maintenance
                  </td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-4 py-3 text-right text-[#444444]">
                      {formatIdr(tco.fiveYearMaintenanceIdr)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-[#F6F3F2] font-semibold">
                  <td className="px-4 py-3.5 text-[#000000]">Total 5-Year Ownership Cost</td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td
                      key={vehicle.id}
                      className={`px-4 py-3.5 text-right ${
                        vehicle.id === "neira-ev" ? "text-[#002C5F]" : "text-[#000000]"
                      }`}
                    >
                      {formatIdr(tco.fiveYearTotalCostIdr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[#595959]">Effective Cost per km</td>
                  {tcoResults.map(({ vehicle, tco }) => (
                    <td key={vehicle.id} className="px-4 py-3 text-right font-semibold text-[#000000]">
                      {formatIdr(tco.costPerKmIdr)} / km
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </section>
        </div>
      </div>

      <div className="mt-10">
        <DisclaimerBar
          title="Regulatory Tax & Illustrative TCO Assumptions"
          body={`${ENERGY_BENCHMARKS.sourceNote} Pure BEV regional exemptions (0% PKB and 0% BBNKB under UU HKPD) are shown for 2026 baseline calculations; 2027 regional continuity remains subject to each province's Perda. HCFI monthly installments are illustrative flat-rate estimates and do not constitute binding credit approval.`}
        />
      </div>
    </div>
  );
}
