"use client";

import { Box, Check, Eye, Layers, Minus, Plus, RotateCcw, TriangleAlert } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { computeCargoPlacement } from "@/components/three/HyundaiVehicle3D";
import type { CameraPreset } from "@/components/three/VehicleStageCanvas";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import {
  CARGO_ITEMS,
  SIMULATOR_VEHICLES,
  type SeatConfiguration,
  type VehicleSpec,
} from "@/data/vehicles";
import { formatIdr } from "@/lib/format";

const VehicleStageCanvas = dynamic(
  () =>
    import("@/components/three/VehicleStageCanvas").then((mod) => mod.VehicleStageCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] w-full flex-col items-center justify-center border border-[#D8D8D8] bg-[#F6F3F2] px-6 text-center sm:h-[520px]">
        <p className="text-sm font-semibold text-[#002C5F]">Initializing 3D Cabin &amp; Cargo Stage</p>
        <p className="mt-1 text-xs text-[#595959]">
          Loading millimeter-scaled vehicle geometry and seat mechanisms
        </p>
      </div>
    ),
  }
);

const FAMILY_PRESETS: { label: string; seat: SeatConfiguration; items: string[] }[] = [
  {
    label: "Daily School & Groceries",
    seat: "all-up",
    items: ["water-gallon", "groceries"],
  },
  {
    label: "Weekend Bandung Family Trip",
    seat: "row3-folded",
    items: ["stroller", "suitcase-m", "suitcase-m", "water-gallon", "groceries"],
  },
  {
    label: "Intercity Mudik Heavy Load",
    seat: "row2-3-folded",
    items: ["stroller", "suitcase-l", "suitcase-l", "suitcase-m", "cooler", "water-gallon"],
  },
];

export function CabinSimulatorClient() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("model");
  const initialVehicle =
    SIMULATOR_VEHICLES.find((v) => v.id === initialParam) ?? SIMULATOR_VEHICLES[0];

  const [vehicleId, setVehicleId] = useState<string>(initialVehicle.id);
  const [seatConfig, setSeatConfig] = useState<SeatConfiguration>("row3-folded");
  const [selectedCargoIds, setSelectedCargoIds] = useState<string[]>([
    "stroller",
    "water-gallon",
    "suitcase-m",
  ]);
  const [viewMode, setViewMode] = useState<"cutaway" | "exterior">("cutaway");
  const [tailgateOpen, setTailgateOpen] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("cutaway-34");

  const vehicle: VehicleSpec =
    SIMULATOR_VEHICLES.find((v) => v.id === vehicleId) ?? SIMULATOR_VEHICLES[0];
  const profile = vehicle.cabin3D!;

  const [paintHex, setPaintHex] = useState<string>(profile.defaultPaintHex);

  const effectiveSeatConfig: SeatConfiguration =
    profile.rows === 2 && seatConfig === "row3-folded" ? "all-up" : seatConfig;

  const handleVehicleSwitch = (nextVehicle: VehicleSpec) => {
    setVehicleId(nextVehicle.id);
    setPaintHex(nextVehicle.cabin3D?.defaultPaintHex ?? "#002C5F");
    if (nextVehicle.cabin3D?.rows === 2 && seatConfig === "row3-folded") {
      setSeatConfig("all-up");
    }
  };

  const addItem = (id: string) => {
    if (selectedCargoIds.length >= 10) return;
    setSelectedCargoIds((prev) => [...prev, id]);
  };

  const removeItem = (id: string) => {
    setSelectedCargoIds((prev) => {
      const idx = prev.lastIndexOf(id);
      if (idx === -1) return prev;
      return [...prev.slice(0, idx), ...prev.slice(idx + 1)];
    });
  };

  const applyPreset = (preset: (typeof FAMILY_PRESETS)[number]) => {
    const validSeat =
      profile.rows === 2 && preset.seat === "row3-folded" ? "all-up" : preset.seat;
    setSeatConfig(validSeat);
    setSelectedCargoIds(preset.items);
  };

  const { placed, usedLiters, capacityLiters, hasOverflow } = useMemo(
    () => computeCargoPlacement(vehicle, effectiveSeatConfig, selectedCargoIds, CARGO_ITEMS),
    [vehicle, effectiveSeatConfig, selectedCargoIds]
  );

  const totalWeightKg = useMemo(
    () => placed.reduce((sum, p) => sum + p.item.weightKg, 0),
    [placed]
  );

  const utilizationPct = Math.min(100, Math.round((usedLiters / Math.max(1, capacityLiters)) * 100));
  const activeSeats = profile.seatsByConfig[effectiveSeatConfig];
  const [bayWmm, bayHmm, bayDmm] = profile.bayMmByConfig[effectiveSeatConfig];

  const fitVerdict = hasOverflow
    ? effectiveSeatConfig === "all-up" && profile.rows === 3
      ? "Overflow detected behind Row 3. Fold Row 3 to expand cargo depth immediately."
      : effectiveSeatConfig !== "row2-3-folded"
        ? "Cargo exceeds active bay footprint. Fold the next seat row or remove an item."
        : "Load exceeds maximum internal bay capacity. Remove one or more items."
    : usedLiters === 0
      ? "Cargo bay is empty. Add family gear on the left to inspect 3D placement."
      : utilizationPct >= 82
        ? "Tight fit. All selected items fit inside the cargo bay with limited spare margin."
        : "Fits comfortably with spare clearance for soft bags and daily essentials.";

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-10">
      {/* Header & Curated 3D Vehicle Switcher */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#D8D8D8] pb-8 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
            3D Cabin and Cargo Simulator
          </h1>
          <p className="mt-2 max-w-[64ch] text-base leading-relaxed text-[#444444]">
            Evaluate real millimeter-scaled seat folding and cargo fit across Hyundai&apos;s key Indonesian models. Compare the 3-row Hyundai NEIRA EV directly against IONIQ 5 and STARGAZER Cartenz.
          </p>
        </div>

        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Choose 3D vehicle">
          {SIMULATOR_VEHICLES.map((v) => {
            const selected = v.id === vehicle.id;
            return (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleVehicleSwitch(v)}
                className={`min-h-[44px] px-4 text-sm font-semibold transition-colors duration-150 ${
                  selected
                    ? "bg-[#002C5F] text-white"
                    : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2] hover:text-[#000000]"
                }`}
              >
                {v.name.replace("Hyundai ", "")} ({v.seats}P)
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Simulator Split (DESIGN.md: 5 cols controls, 7 cols live 3D visual) */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Control Column */}
        <div className="space-y-6 lg:col-span-5">
          {/* Seat Configuration Panel */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
            <h2 className="text-base font-semibold text-[#000000]">
              Seat Folding Configuration
            </h2>
            <p className="mt-1 text-xs text-[#595959]">
              Switch rows to animate seat backs and recalculate usable load floor depth.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setSeatConfig("all-up")}
                aria-pressed={effectiveSeatConfig === "all-up"}
                className={`flex min-h-[48px] items-center justify-between border px-4 py-2.5 text-left text-sm transition-colors duration-150 ${
                  effectiveSeatConfig === "all-up"
                    ? "border-[#444444] bg-[#444444] text-white"
                    : "border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                }`}
              >
                <span className="font-semibold">
                  {profile.rows === 3 ? "All 3 Rows Up" : "All 2 Rows Up"}
                </span>
                <span className="text-xs tabular-nums">
                  {profile.seatsByConfig["all-up"]} seats / {vehicle.cargoLiters.allUp} L
                </span>
              </button>

              {profile.rows === 3 && (
                <button
                  type="button"
                  onClick={() => setSeatConfig("row3-folded")}
                  aria-pressed={effectiveSeatConfig === "row3-folded"}
                  className={`flex min-h-[48px] items-center justify-between border px-4 py-2.5 text-left text-sm transition-colors duration-150 ${
                    effectiveSeatConfig === "row3-folded"
                      ? "border-[#444444] bg-[#444444] text-white"
                      : "border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                  }`}
                >
                  <span className="font-semibold">Row 3 Folded Flat</span>
                  <span className="text-xs tabular-nums">
                    {profile.seatsByConfig["row3-folded"]} seats / {vehicle.cargoLiters.row3Folded} L
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSeatConfig("row2-3-folded")}
                aria-pressed={effectiveSeatConfig === "row2-3-folded"}
                className={`flex min-h-[48px] items-center justify-between border px-4 py-2.5 text-left text-sm transition-colors duration-150 ${
                  effectiveSeatConfig === "row2-3-folded"
                    ? "border-[#444444] bg-[#444444] text-white"
                    : "border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                }`}
              >
                <span className="font-semibold">
                  {profile.rows === 3 ? "Rows 2 & 3 Folded Flat" : "Row 2 Folded Flat"}
                </span>
                <span className="text-xs tabular-nums">
                  {profile.seatsByConfig["row2-3-folded"]} seats /{" "}
                  {vehicle.cargoLiters.row23Folded.toLocaleString("en-US")} L
                </span>
              </button>
            </div>

            {/* Family Scenario Presets */}
            <div className="mt-5 border-t border-[#D8D8D8] pt-4">
              <p className="text-xs font-semibold text-[#444444]">Quick Indonesian Trip Scenarios</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {FAMILY_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="min-h-[36px] border border-[#D8D8D8] bg-[#F6F3F2] px-3 text-xs font-medium text-[#000000] transition-colors hover:border-[#002C5F] hover:bg-white"
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedCargoIds([])}
                  className="inline-flex min-h-[36px] items-center gap-1 border border-[#D8D8D8] bg-white px-3 text-xs font-medium text-[#595959] hover:text-[#000000]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>
          </section>

          {/* Everyday Family Cargo Items Picker */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#000000]">
                Family Cargo Items ({selectedCargoIds.length}/10)
              </h2>
              <span className="text-xs tabular-nums text-[#595959]">
                {totalWeightKg.toFixed(1)} kg loaded
              </span>
            </div>

            <div className="mt-4 divide-y divide-[#D8D8D8] border-t border-[#D8D8D8]">
              {CARGO_ITEMS.map((item) => {
                const count = selectedCargoIds.filter((id) => id === item.id).length;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 border border-[#B7B7B7]"
                          style={{ backgroundColor: item.colorHex }}
                          aria-hidden="true"
                        />
                        <p className="truncate text-sm font-medium text-[#000000]">{item.name}</p>
                      </div>
                      <p className="mt-0.5 text-xs tabular-nums text-[#595959]">
                        {item.volumeLiters} L &middot; {item.dimensionsMm.width}x
                        {item.dimensionsMm.depth}x{item.dimensionsMm.height} mm
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={count === 0}
                        aria-label={`Remove ${item.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center border border-[#D8D8D8] bg-white text-[#000000] transition-colors hover:bg-[#F2F2F2] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold tabular-nums text-[#000000]">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => addItem(item.id)}
                        disabled={selectedCargoIds.length >= 10}
                        aria-label={`Add ${item.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center border border-[#002C5F] bg-[#002C5F] text-white transition-colors hover:bg-[#063162] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Live 3D Stage & Capacity Readout Column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Camera & Cutaway Control Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border border-[#D8D8D8] bg-[#FFFFFF] p-3">
            <div className="flex flex-wrap gap-1" role="group" aria-label="Camera angle presets">
              {(
                [
                  { id: "cutaway-34", label: "3/4 Cutaway" },
                  { id: "rear-trunk", label: "Rear Trunk" },
                  { id: "top-plan", label: "Top Plan" },
                  { id: "side-profile", label: "Side Profile" },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraPreset(cam.id)}
                  className={`min-h-[38px] px-3 text-xs font-semibold transition-colors ${
                    cameraPreset === cam.id
                      ? "bg-[#444444] text-white"
                      : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === "cutaway" ? "exterior" : "cutaway"))}
                className={`inline-flex min-h-[38px] items-center gap-1.5 border px-3 text-xs font-semibold transition-colors ${
                  viewMode === "cutaway"
                    ? "border-[#002C5F] bg-[#002C5F] text-white"
                    : "border-[#000000] bg-white text-[#000000] hover:bg-[#F2F2F2]"
                }`}
              >
                {viewMode === "cutaway" ? (
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {viewMode === "cutaway" ? "X-Ray Cutaway" : "Solid Body"}
              </button>

              <button
                type="button"
                onClick={() => setTailgateOpen((prev) => !prev)}
                className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#D8D8D8] bg-white px-3 text-xs font-semibold text-[#000000] hover:bg-[#F6F3F2]"
              >
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                Tailgate: {tailgateOpen ? "Open" : "Closed"}
              </button>
            </div>
          </div>

          {/* 3D WebGL Viewport */}
          <VehicleStageCanvas
            vehicle={vehicle}
            seatConfig={effectiveSeatConfig}
            selectedCargoIds={selectedCargoIds}
            cargoCatalog={CARGO_ITEMS}
            viewMode={viewMode}
            paintHex={paintHex}
            tailgateOpen={tailgateOpen}
            cameraPreset={cameraPreset}
            heightClassName="h-[420px] sm:h-[500px]"
          />

          {/* Live Fit Verdict & Tabular Metrics */}
          <div
            className={`border p-5 ${
              hasOverflow
                ? "border-[#B91C1C] bg-[#FEF2F2]"
                : "border-[#D8D8D8] bg-[#F6F3F2]"
            }`}
          >
            <div className="flex items-start gap-3">
              {hasOverflow ? (
                <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
              ) : (
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" aria-hidden="true" />
              )}
              <div className="flex-1">
                <p
                  className={`text-sm font-semibold ${
                    hasOverflow ? "text-[#B91C1C]" : "text-[#000000]"
                  }`}
                >
                  {fitVerdict}
                </p>

                {/* Progress Utilization Bar */}
                <div className="mt-3 h-2.5 w-full bg-[#D8D8D8]">
                  <div
                    className={`h-full transition-all duration-200 ${
                      hasOverflow ? "bg-[#B91C1C]" : "bg-[#00AAD2]"
                    }`}
                    style={{ width: `${Math.min(100, (usedLiters / Math.max(1, capacityLiters)) * 100)}%` }}
                  />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-[#595959]">Seated Passengers</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                      {activeSeats} Adults
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#595959]">Used / Bay Capacity</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                      {usedLiters} / {capacityLiters.toLocaleString("en-US")} L
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#595959]">Usable Bay (W x D)</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                      {bayWmm} x {bayDmm} mm
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#595959]">Front Frunk Bonus</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#002C5F]">
                      {vehicle.cargoLiters.frunk > 0 ? `+${vehicle.cargoLiters.frunk} L EV` : "None (ICE)"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          {/* Paint Swatches + Architectural Structural Comparison Strip */}
          <div className="grid grid-cols-1 gap-4 border border-[#D8D8D8] bg-[#FFFFFF] p-5 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-[#000000]">
                {vehicle.name} Architectural Notes
              </h3>
              <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[#444444]">
                <li>
                  &bull; Floor architecture:{" "}
                  <strong className="text-[#000000]">
                    {profile.flatFloor
                      ? "Flat EV floor (no transmission tunnel)"
                      : "Raised ICE exhaust center tunnel"}
                  </strong>
                </li>
                <li>
                  &bull; Bay height clearance: <strong className="tabular-nums">{bayHmm} mm</strong> | Ground clearance:{" "}
                  <strong className="tabular-nums">{vehicle.dimensionsMm.groundClearance} mm</strong>
                </li>
                <li>
                  &bull; Starting OTR Jakarta: <strong className="tabular-nums">{formatIdr(vehicle.otrJakarta)}</strong>
                </li>
              </ul>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-[#000000]">Exterior Color Preview</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {profile.paintOptions.map((opt) => (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => setPaintHex(opt.hex)}
                      title={opt.name}
                      aria-label={`Exterior paint ${opt.name}`}
                      className={`h-8 w-8 border ${
                        paintHex === opt.hex
                          ? "border-2 border-[#002C5F]"
                          : "border-[#B7B7B7]"
                      }`}
                      style={{ backgroundColor: opt.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <Link
                  href={`/tco?compare=${vehicle.id}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center bg-[#002C5F] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#063162]"
                >
                  Compare {vehicle.name.replace("Hyundai ", "")} 5-Year TCO &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <DisclaimerBar
          title="3D Architectural Packing Disclaimer"
          body="Vehicle exterior envelopes and wheelbases match official Hyundai Indonesia millimeter dimensions (NEIRA 4,830 x 1,900 x 1,760 mm; IONIQ 5 4,635 x 1,890 x 1,605 mm; STARGAZER Cartenz 4,460 x 1,780 x 1,695 mm). Internal cargo bay profiles and 3D packing footprints are illustrative engineering approximations for pre-purchase comparison and should be verified physically at an authorized HMID dealer."
        />
      </div>
    </div>
  );
}
