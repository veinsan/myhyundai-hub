"use client";

import { BatteryCharging, Flame, Gauge, Zap } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import {
  POWERTRAIN_MODELS,
  evaluatePowertrainState,
  type DrivingConditionMode,
  type PowertrainSimId,
} from "@/data/powertrain";
import { formatIdr } from "@/lib/format";

const PowertrainStageCanvas = dynamic(
  () =>
    import("@/components/three/PowertrainStageCanvas").then(
      (mod) => mod.PowertrainStageCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[420px] w-full flex-col items-center justify-center border border-[#D8D8D8] bg-[#1C1F26] px-6 text-center text-white sm:h-[480px]">
        <p className="text-base font-semibold">Loading 3D Blender Powertrain Chassis</p>
        <p className="mt-1.5 text-sm text-[#CCCCCC]">
          Preparing modular EV battery, 1.6T-GDi hybrid engine, and live energy conduits
        </p>
      </div>
    ),
  }
);

const ROAD_SCENARIOS: {
  id: string;
  label: string;
  speed: number;
  condition: DrivingConditionMode;
  desc: string;
}[] = [
  {
    id: "macet",
    label: "Macet Kota (<30 km/h)",
    speed: 22,
    condition: "normal",
    desc: "Stop & go Sudirman/TB Simatupang: Hybrid murni EV Mode, mesin bensin mati.",
  },
  {
    id: "cruise",
    label: "Cruising Normal (65 km/h)",
    speed: 65,
    condition: "normal",
    desc: "Jalan raya stabil: Mesin bensin bekerja efisien + isi baterai hybrid.",
  },
  {
    id: "tol",
    label: "Tol / Menyalip (115 km/h)",
    speed: 115,
    condition: "overtake",
    desc: "Kecepatan tinggi / tanjakan: Hybrid gabungkan mesin turbo + motor listrik (235 PS).",
  },
  {
    id: "regen",
    label: "Rem / Turunan (Regen)",
    speed: 55,
    condition: "braking",
    desc: "Deselerasi: Energi gerak roda balik mengisi baterai (EV & Hybrid).",
  },
];

export function PowertrainSimulatorClient() {
  // Default to Hybrid first so buyers immediately see <35km/h EV, 36-90km/h Engine+Charge, >90km/h Combined!
  const [selectedModelId, setSelectedModelId] = useState<PowertrainSimId>("santafe-hev");
  const [speedKmh, setSpeedKmh] = useState<number>(24);
  const [condition, setCondition] = useState<DrivingConditionMode>("normal");

  const profile =
    POWERTRAIN_MODELS.find((m) => m.id === selectedModelId) ?? POWERTRAIN_MODELS[0];

  const liveState = useMemo(
    () => evaluatePowertrainState(selectedModelId, speedKmh, condition),
    [selectedModelId, speedKmh, condition]
  );

  const badgeStyles =
    liveState.modeBadgeColor === "cyan"
      ? "bg-[#00AAD2] text-[#000000]"
      : liveState.modeBadgeColor === "green"
        ? "bg-[#15803D] text-white"
        : liveState.modeBadgeColor === "blue"
          ? "bg-[#002C5F] text-white"
          : "bg-[#B45309] text-white";

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-10">
      {/* Header + Clean Single-Row Powertrain Switcher */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#D8D8D8] pb-8 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
            3D Powertrain &amp; Energy-Flow Simulator
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-[#333333]">
            Understand exactly how Hyundai Pure EV, Parallel-Series Hybrid, and Petrol ICE powertrains operate across real Indonesian speeds: from Jakarta traffic under 30 km/h to highway overtaking and regenerative braking.
          </p>
        </div>

        <div
          className="flex shrink-0 flex-nowrap overflow-x-auto border border-[#D8D8D8] bg-white"
          role="tablist"
          aria-label="Choose powertrain architecture"
        >
          {POWERTRAIN_MODELS.map((m, idx) => {
            const active = m.id === selectedModelId;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedModelId(m.id)}
                className={`min-h-[46px] shrink-0 whitespace-nowrap px-4 text-sm font-semibold transition-colors ${
                  idx > 0 ? "border-l border-[#D8D8D8]" : ""
                } ${
                  active
                    ? "bg-[#002C5F] text-white"
                    : "bg-white text-[#333333] hover:bg-[#F6F3F2] hover:text-[#000000]"
                }`}
              >
                {m.vehicleName.replace("Hyundai ", "").replace("The All-New ", "")} ({m.id === "neira-ev" ? "EV" : m.id === "santafe-hev" ? "Hybrid" : "Petrol"})
              </button>
            );
          })}
        </div>
      </div>

      {/* One-Click Real Indonesian Road Scenarios */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ROAD_SCENARIOS.map((sc) => {
          const isCurrent = speedKmh === sc.speed && condition === sc.condition;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                setSpeedKmh(sc.speed);
                setCondition(sc.condition);
              }}
              className={`border p-4 text-left transition-colors ${
                isCurrent
                  ? "border-[#002C5F] bg-[#F6F3F2]"
                  : "border-[#D8D8D8] bg-white hover:border-[#002C5F]"
              }`}
            >
              <p className="text-sm font-semibold text-[#000000]">{sc.label}</p>
              <p className="mt-1 text-sm leading-snug text-[#4A4A4A]">{sc.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Main Split: Left 5 cols Speed/Throttle Controls & Telemetry, Right 7 cols 3D Chassis */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Interactive Speed & Pedal Control Panel */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between">
              <label htmlFor="speed-slider" className="text-base font-semibold text-[#000000]">
                Simulated Vehicle Speed
              </label>
              <span className="text-2xl font-bold tabular-nums text-[#002C5F]">
                {speedKmh} km/h
              </span>
            </div>

            <input
              id="speed-slider"
              type="range"
              min={0}
              max={150}
              step={1}
              value={speedKmh}
              onChange={(e) => setSpeedKmh(Number(e.target.value))}
              className="hyundai-slider mt-4"
            />
            <div className="mt-2 flex justify-between text-xs font-medium tabular-nums text-[#4A4A4A]">
              <span>0 km/h (Stop)</span>
              <span>35 km/h (City EV)</span>
              <span>90 km/h (Cruise)</span>
              <span>150 km/h</span>
            </div>

            <div className="mt-6">
              <p className="text-sm font-semibold text-[#000000]">Driving / Pedal Condition</p>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "normal", label: "Normal Drive" },
                    { id: "overtake", label: "Full Throttle" },
                    { id: "braking", label: "Braking / Regen" },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCondition(c.id)}
                    className={`min-h-[44px] border px-2 text-xs font-semibold transition-colors ${
                      condition === c.id
                        ? "border-[#444444] bg-[#444444] text-white"
                        : "border-[#D8D8D8] bg-white text-[#333333] hover:bg-[#F6F3F2]"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Live Powertrain Mode & Power Split Explanation */}
          <section className="flex flex-1 flex-col justify-between border border-[#D8D8D8] bg-[#F6F3F2] p-6">
            <div>
              <span className={`inline-block rounded-[2px] px-3 py-1 text-xs font-semibold ${badgeStyles}`}>
                {liveState.modeName}
              </span>

              <p className="mt-4 text-base leading-relaxed text-[#1A1A1A]">
                {liveState.explanation}
              </p>

              {/* Live Power Source Mix Bar */}
              <div className="mt-5">
                <div className="flex justify-between text-sm font-semibold">
                  <span className="text-[#002C5F]">Electric Motor: {liveState.evPowerSharePct}%</span>
                  <span className="text-[#B45309]">Petrol Engine: {liveState.petrolPowerSharePct}%</span>
                </div>
                <div className="mt-2 flex h-3.5 w-full overflow-hidden bg-[#D8D8D8]">
                  <div
                    className="h-full bg-[#00AAD2] transition-all duration-200"
                    style={{ width: `${liveState.evPowerSharePct}%` }}
                  />
                  <div
                    className="h-full bg-[#D97706] transition-all duration-200"
                    style={{ width: `${liveState.petrolPowerSharePct}%` }}
                  />
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[#D8D8D8] pt-4 text-sm tabular-nums">
                <div>
                  <dt className="text-[#4A4A4A]">Live Power Output</dt>
                  <dd className="mt-0.5 text-lg font-semibold text-[#000000]">
                    {liveState.livePowerPs} PS
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4A4A4A]">Engine Speed</dt>
                  <dd className="mt-0.5 text-lg font-semibold text-[#000000]">
                    {liveState.engineRpm === 0 ? "0 RPM (Off)" : `${liveState.engineRpm.toLocaleString("en-US")} RPM`}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4A4A4A]">Live Consumption</dt>
                  <dd className="mt-0.5 font-semibold text-[#002C5F]">
                    {liveState.liveEfficiencyLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4A4A4A]">Est. Energy / 100 km</dt>
                  <dd className="mt-0.5 font-semibold text-[#000000]">
                    {liveState.liveCostPer100KmIdr === 0
                      ? "Rp0 (Regen / EV Coast)"
                      : formatIdr(liveState.liveCostPer100KmIdr)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-[#D8D8D8] pt-4">
              <Link
                href="/tco"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center bg-[#002C5F] px-4 text-sm font-semibold text-white hover:bg-[#063162]"
              >
                Calculate 5-Year Fuel &amp; Tax Savings &rarr;
              </Link>
            </div>
          </section>
        </div>

        {/* Right 3D Blender Powertrain Cutaway Stage + Hardware Specs */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          <PowertrainStageCanvas
            profile={profile}
            liveState={liveState}
            speedKmh={speedKmh}
          />

          <div className="grid grid-cols-1 gap-4 border border-[#D8D8D8] bg-[#FFFFFF] p-6 sm:grid-cols-2">
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center gap-2 font-semibold text-[#002C5F]">
                <Zap className="h-4 w-4" aria-hidden="true" />
                <span>{profile.vehicleName} Hardware</span>
              </div>
              <p className="text-[#333333]">
                <strong className="text-[#000000]">Peak Output:</strong> {profile.peakPowerLabel}
              </p>
              <p className="text-[#333333]">
                <strong className="text-[#000000]">Torque:</strong> {profile.peakTorqueLabel}
              </p>
              <p className="text-[#333333]">
                <strong className="text-[#000000]">Transmission:</strong> {profile.transmissionLabel}
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center gap-2 font-semibold text-[#002C5F]">
                <BatteryCharging className="h-4 w-4" aria-hidden="true" />
                <span>Energy &amp; Fuel Profile</span>
              </div>
              <p className="text-[#333333]">
                <strong className="text-[#000000]">Battery:</strong> {profile.batteryLabel}
              </p>
              <p className="text-[#333333]">
                <strong className="text-[#000000]">City Traffic:</strong> {profile.typicalCityEfficiency}
              </p>
              <p className="text-[#333333]">
                <strong className="text-[#000000]">Highway:</strong> {profile.typicalHighwayEfficiency}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Pre-Sale Comparison Table: EV vs Hybrid vs Petrol */}
      <section className="mt-12">
        <h2 className="text-[1.5rem] font-semibold text-[#000000]">
          Pre-Sale Powertrain Decision Guide: EV vs Hybrid vs Petrol
        </h2>
        <p className="mt-2 max-w-3xl text-base text-[#333333]">
          Compare how each Hyundai powertrain fits Indonesian daily commuting, intercity road trips, and 5-year running budgets.
        </p>

        <div className="mt-6 overflow-x-auto border border-[#D8D8D8] bg-[#FFFFFF]">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D8D8D8] bg-[#F2F2F2] font-semibold text-[#1A1A1A]">
                <th className="px-5 py-4">Buyer Consideration</th>
                <th className="px-5 py-4">Hyundai NEIRA (Pure EV)</th>
                <th className="px-5 py-4">SANTA FE (1.6T-GDi Hybrid)</th>
                <th className="px-5 py-4">STARGAZER Cartenz (Petrol)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8D8D8] text-[#333333]">
              <tr>
                <td className="px-5 py-4 font-semibold text-[#000000]">
                  <span className="inline-flex items-center gap-2">
                    <Gauge className="h-4 w-4 text-[#002C5F]" aria-hidden="true" />
                    Stop &amp; Go Traffic (&lt;35 km/h)
                  </span>
                </td>
                <td className="px-5 py-4">100% electric + regenerative braking; zero idle burn</td>
                <td className="px-5 py-4">EV Mode (petrol engine OFF); ultra-quiet &amp; 0 fuel idle</td>
                <td className="px-5 py-4">1.5L engine idles continuously (~0.9 L/hr wasted)</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-[#000000]">
                  <span className="inline-flex items-center gap-2">
                    <Flame className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                    Typical Energy Cost / km
                  </span>
                </td>
                <td className="px-5 py-4 font-semibold tabular-nums text-[#15803D]">~Rp218 / km (PLN Home)</td>
                <td className="px-5 py-4 font-semibold tabular-nums text-[#002C5F]">~Rp840 / km (Pertamax)</td>
                <td className="px-5 py-4 font-semibold tabular-nums text-[#000000]">~Rp1,181 / km (Pertamax)</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-[#000000]">Regional PKB &amp; BBNKB Tax</td>
                <td className="px-5 py-4 font-semibold text-[#15803D]">0% PKB &amp; 0% BBNKB (UU HKPD)</td>
                <td className="px-5 py-4">Full regional PKB + BBNKB + 66% opsen</td>
                <td className="px-5 py-4">Full regional PKB + BBNKB + 66% opsen</td>
              </tr>
              <tr>
                <td className="px-5 py-4 font-semibold text-[#000000]">Long Intercity Flexibility</td>
                <td className="px-5 py-4">Up to 460 km range + Trans-Java SPKLU DC Fast Charge</td>
                <td className="px-5 py-4">Refuel at any SPBU nationwide; zero range planning</td>
                <td className="px-5 py-4">Refuel at any SPBU nationwide; lowest upfront OTR</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-10">
        <DisclaimerBar
          title="Illustrative Powertrain Physics & Efficiency Note"
          body="Powertrain operating zones (Hybrid EV mode below ~35 km/h, engine cruise + battery recharge at 36-90 km/h, combined 235 PS / 367 Nm output under heavy acceleration, and regenerative braking) are modeled from official Hyundai Indonesia 1.6T-GDi Hybrid, NEIRA EV, and STARGAZER Cartenz technical specifications. Real-world fuel/energy consumption varies with road gradient, AC load, tire pressure, and driving style."
        />
      </div>
    </div>
  );
}
