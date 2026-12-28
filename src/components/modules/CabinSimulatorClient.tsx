"use client";

import {
  Box,
  Check,
  Eye,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  TriangleAlert,
  Users,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { computeCargoPlacement } from "@/components/three/cargoPlacement";
import type { EnvironmentPresetId } from "@/components/three/IrlPostEffects";
import {
  detectLowPowerGpu,
  type CameraPreset,
} from "@/components/three/VehicleStageCanvas";
import { DisclaimerBar } from "@/components/ui/DisclaimerBar";
import {
  FAMILY_OCCUPANTS,
  FAMILY_SCENARIO_PRESETS,
  type FamilyOccupantSpec,
  type FamilyScenarioPreset,
} from "@/data/familyOccupants";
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
      <div className="flex h-[460px] w-full flex-col items-center justify-center border border-[#D8D8D8] bg-[#F6F3F2] px-6 text-center sm:h-[540px]">
        <p className="text-sm font-semibold text-[#002C5F]">
          Initializing 3D Showroom &amp; Family Simulator
        </p>
        <p className="mt-1 text-xs text-[#595959]">
          Loading Blender GLB model, cabin seats, and adaptive rendering pipeline
        </p>
      </div>
    ),
  }
);

type ControlTab = "family" | "cargo";

export function CabinSimulatorClient() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("model");
  const initialVehicle =
    SIMULATOR_VEHICLES.find((v) => v.id === initialParam) ?? SIMULATOR_VEHICLES[0];

  const [vehicleId, setVehicleId] = useState<string>(initialVehicle.id);
  const [seatConfig, setSeatConfig] = useState<SeatConfiguration>("row3-folded");
  const [selectedOccupantIds, setSelectedOccupantIds] = useState<string[]>([
    "ayah",
    "istri",
    "balita-isofix",
  ]);
  const [selectedCargoIds, setSelectedCargoIds] = useState<string[]>([
    "stroller",
    "water-gallon",
    "suitcase-m",
  ]);
  const [activeControlTab, setActiveControlTab] = useState<ControlTab>("family");
  const [viewMode, setViewMode] = useState<"cutaway" | "exterior">("cutaway");
  const [tailgateOpen, setTailgateOpen] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("cutaway-34");
  const [envPreset, setEnvPreset] = useState<EnvironmentPresetId>("showroom");
  // Auto-disables heavy post-processing on phones and integrated GPUs like Intel UHD
  const [ultraFx, setUltraFx] = useState<boolean>(false);
  const [autoReducedGpu, setAutoReducedGpu] = useState<boolean>(false);
  const [interlockNotice, setInterlockNotice] = useState<string | null>(null);

  useEffect(() => {
    const lowPower = detectLowPowerGpu();
    setAutoReducedGpu(lowPower);
    setUltraFx(!lowPower);
  }, []);

  const vehicle: VehicleSpec =
    SIMULATOR_VEHICLES.find((v) => v.id === vehicleId) ?? SIMULATOR_VEHICLES[0];
  const profile = vehicle.cabin3D!;

  const [paintHex, setPaintHex] = useState<string>(profile.defaultPaintHex);

  const effectiveSeatConfig: SeatConfiguration =
    profile.rows === 2 && seatConfig === "row3-folded" ? "all-up" : seatConfig;

  const handleVehicleSwitch = (nextVehicle: VehicleSpec) => {
    setVehicleId(nextVehicle.id);
    setPaintHex(nextVehicle.cabin3D?.defaultPaintHex ?? "#ECEAE5");
    setInterlockNotice(null);

    if (nextVehicle.cabin3D?.rows === 2) {
      if (seatConfig === "row3-folded") {
        setSeatConfig("all-up");
      }
      const hadRow3People = selectedOccupantIds.some(
        (id) => FAMILY_OCCUPANTS.find((o) => o.id === id)?.row === 3
      );
      if (hadRow3People) {
        setSelectedOccupantIds((prev) =>
          prev.filter((id) => FAMILY_OCCUPANTS.find((o) => o.id === id)?.row !== 3)
        );
        setInterlockNotice(
          `${nextVehicle.name} is a 5-seater (2-row) vehicle. Row 3 family members were removed; switch to 7-seat Hyundai NEIRA to seat Row 3 passengers.`
        );
      }
    }
  };

  const handleSeatConfigChange = (nextConfig: SeatConfiguration) => {
    setSeatConfig(nextConfig);
    setInterlockNotice(null);

    const maxAllowedRow =
      nextConfig === "row2-3-folded" ? 1 : nextConfig === "row3-folded" ? 2 : 3;

    const displaced = selectedOccupantIds.filter((id) => {
      const occ = FAMILY_OCCUPANTS.find((o) => o.id === id);
      return occ && occ.row > maxAllowedRow;
    });

    if (displaced.length > 0) {
      setSelectedOccupantIds((prev) => prev.filter((id) => !displaced.includes(id)));
      setInterlockNotice(
        `${displaced.length} family member(s) in folded seat row(s) were automatically unseated for safety.`
      );
    }
  };

  const toggleOccupant = (occ: FamilyOccupantSpec) => {
    setInterlockNotice(null);
    const exists = selectedOccupantIds.includes(occ.id);

    if (exists) {
      setSelectedOccupantIds((prev) => prev.filter((id) => id !== occ.id));
      return;
    }

    if (occ.row === 3 && profile.rows < 3) {
      setInterlockNotice(
        `${vehicle.name} has 2 seat rows (5 seats max). Switch to Hyundai NEIRA or STARGAZER Cartenz to seat ${occ.label} in Row 3.`
      );
      return;
    }

    if (occ.row === 3 && effectiveSeatConfig !== "all-up") {
      setSeatConfig("all-up");
      setInterlockNotice(`Row 3 automatically unfolded upright to seat ${occ.label}.`);
    } else if (occ.row === 2 && effectiveSeatConfig === "row2-3-folded") {
      setSeatConfig(profile.rows === 3 ? "row3-folded" : "all-up");
      setInterlockNotice(`Row 2 automatically unfolded upright to seat ${occ.label}.`);
    }

    setSelectedOccupantIds((prev) => [...prev, occ.id]);
  };

  const applyFamilyScenario = (preset: FamilyScenarioPreset) => {
    setInterlockNotice(null);
    const validSeat =
      profile.rows === 2 && preset.seatConfig === "row3-folded"
        ? "all-up"
        : preset.seatConfig;
    const validOccupants = preset.occupantIds.filter((id) => {
      const occ = FAMILY_OCCUPANTS.find((o) => o.id === id);
      if (!occ) return false;
      if (occ.row === 3 && profile.rows < 3) return false;
      return true;
    });

    if (validOccupants.length < preset.occupantIds.length) {
      setInterlockNotice(
        `Applied ${preset.label} adjusted for 5-seat ${vehicle.name} (Row 3 passengers require 7-seat NEIRA or STARGAZER Cartenz).`
      );
    }

    setSeatConfig(validSeat);
    setSelectedOccupantIds(validOccupants);
    setSelectedCargoIds(preset.cargoIds);
    setViewMode("cutaway");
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

  const activeOccupants = useMemo(
    () =>
      FAMILY_OCCUPANTS.filter((o) => {
        if (!selectedOccupantIds.includes(o.id)) return false;
        if (o.row === 3 && (profile.rows < 3 || effectiveSeatConfig !== "all-up")) return false;
        if (o.row === 2 && effectiveSeatConfig === "row2-3-folded") return false;
        return true;
      }),
    [selectedOccupantIds, profile.rows, effectiveSeatConfig]
  );

  const { placed, usedLiters, capacityLiters, hasOverflow } = useMemo(
    () => computeCargoPlacement(vehicle, effectiveSeatConfig, selectedCargoIds, CARGO_ITEMS),
    [vehicle, effectiveSeatConfig, selectedCargoIds]
  );

  const occupantsWeightKg = useMemo(
    () => activeOccupants.reduce((sum, o) => sum + o.weightKg, 0),
    [activeOccupants]
  );
  const cargoWeightKg = useMemo(
    () => placed.reduce((sum, p) => sum + p.item.weightKg, 0),
    [placed]
  );
  const totalPayloadKg = occupantsWeightKg + cargoWeightKg;

  const utilizationPct = Math.min(
    100,
    Math.round((usedLiters / Math.max(1, capacityLiters)) * 100)
  );
  const availableSeats = profile.seatsByConfig[effectiveSeatConfig];
  const [bayWmm, bayHmm, bayDmm] = profile.bayMmByConfig[effectiveSeatConfig];
  const hasCenterRow2Occupant = activeOccupants.some((o) => o.seatSlot === "row2-center");

  const fitVerdict = hasOverflow
    ? effectiveSeatConfig === "all-up" && profile.rows === 3
      ? "Cargo overflow behind Row 3. Fold Row 3 (max 5 passengers) or move soft bags to the 22 L EV frunk."
      : effectiveSeatConfig !== "row2-3-folded"
        ? "Cargo exceeds active bay footprint. Fold the next seat row or remove an item."
        : "Load exceeds maximum internal bay capacity. Remove one or more items."
    : usedLiters === 0
      ? `${activeOccupants.length} family member(s) seated. Add luggage to test real trunk fit.`
      : utilizationPct >= 82
        ? `Tight fit with ${activeOccupants.length} passenger(s) onboard. All cargo fits inside the bay.`
        : `Fits comfortably with ${activeOccupants.length} family member(s) and spare clearance remaining.`;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-10">
      {/* Header & Curated 3D Vehicle Switcher */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#D8D8D8] pb-8 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
            3D Cabin, Family &amp; Cargo Simulator
          </h1>
          <p className="mt-2 max-w-[68ch] text-base leading-relaxed text-[#444444]">
            Seat your actual family (husband, wife, kids, toddler ISOFIX car seat, and Row 3 grandparents), fold seats, and load millimeter-scaled luggage inside Blender-built Hyundai 3D models.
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

      {/* Quick Real-Life Indonesian Family Trip Scenarios */}
      <div className="mt-6 border border-[#D8D8D8] bg-[#F6F3F2] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#002C5F]">
            One-Click Indonesian Family Simulation Presets
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedOccupantIds(["ayah"]);
              setSelectedCargoIds([]);
              setInterlockNotice(null);
            }}
            className="inline-flex min-h-[34px] items-center gap-1 border border-[#D8D8D8] bg-white px-3 text-xs font-medium text-[#444444] hover:text-[#000000]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset to Driver Only
          </button>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {FAMILY_SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyFamilyScenario(preset)}
              className="flex flex-col border border-[#D8D8D8] bg-white p-3 text-left transition-colors hover:border-[#002C5F] hover:bg-[#FFFFFF]"
            >
              <span className="text-xs font-semibold text-[#000000]">{preset.label}</span>
              <span className="mt-1 text-xs leading-snug text-[#595959]">{preset.subtitle}</span>
            </button>
          ))}
        </div>
      </div>

      {interlockNotice && (
        <div
          role="status"
          className="mt-4 border border-[#002C5F] bg-[#F6F3F2] px-4 py-3 text-xs font-medium text-[#002C5F]"
        >
          {interlockNotice}
        </div>
      )}

      {/* Main 2-Column Simulator Split */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Control Column */}
        <div className="space-y-6 lg:col-span-5">
          {/* Seat Configuration Panel */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-5">
            <h2 className="text-base font-semibold text-[#000000]">
              Seat Folding Configuration
            </h2>
            <p className="mt-1 text-xs text-[#595959]">
              Animated seat backrests automatically coordinate with seated family members.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => handleSeatConfigChange("all-up")}
                aria-pressed={effectiveSeatConfig === "all-up"}
                className={`flex min-h-[46px] items-center justify-between border px-4 py-2 text-left text-sm transition-colors duration-150 ${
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
                  onClick={() => handleSeatConfigChange("row3-folded")}
                  aria-pressed={effectiveSeatConfig === "row3-folded"}
                  className={`flex min-h-[46px] items-center justify-between border px-4 py-2 text-left text-sm transition-colors duration-150 ${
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
                onClick={() => handleSeatConfigChange("row2-3-folded")}
                aria-pressed={effectiveSeatConfig === "row2-3-folded"}
                className={`flex min-h-[46px] items-center justify-between border px-4 py-2 text-left text-sm transition-colors duration-150 ${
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
          </section>

          {/* Tabbed Family Occupants & Cargo Picker */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF]">
            <div className="grid grid-cols-2 border-b border-[#D8D8D8]" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeControlTab === "family"}
                onClick={() => setActiveControlTab("family")}
                className={`inline-flex min-h-[48px] items-center justify-center gap-2 text-sm font-semibold transition-colors ${
                  activeControlTab === "family"
                    ? "bg-[#444444] text-white"
                    : "bg-[#F6F3F2] text-[#444444] hover:text-[#000000]"
                }`}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                Family ({activeOccupants.length}/{vehicle.seats})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeControlTab === "cargo"}
                onClick={() => setActiveControlTab("cargo")}
                className={`inline-flex min-h-[48px] items-center justify-center gap-2 text-sm font-semibold transition-colors ${
                  activeControlTab === "cargo"
                    ? "bg-[#444444] text-white"
                    : "bg-[#F6F3F2] text-[#444444] hover:text-[#000000]"
                }`}
              >
                <Box className="h-4 w-4" aria-hidden="true" />
                Cargo ({selectedCargoIds.length}/10)
              </button>
            </div>

            {activeControlTab === "family" ? (
              <div className="p-5">
                <div className="flex items-center justify-between text-xs text-[#595959]">
                  <span>Toggle family members to seat inside 3D cabin</span>
                  <span className="font-semibold tabular-nums text-[#000000]">
                    {occupantsWeightKg} kg
                  </span>
                </div>

                <div className="mt-3 divide-y divide-[#D8D8D8] border-t border-[#D8D8D8]">
                  {FAMILY_OCCUPANTS.map((occ) => {
                    const seated = activeOccupants.some((a) => a.id === occ.id);
                    const unavailableInModel = occ.row === 3 && profile.rows < 3;
                    return (
                      <div
                        key={occ.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3 w-3 shrink-0 border border-[#B7B7B7]"
                              style={{ backgroundColor: occ.shirtHex }}
                              aria-hidden="true"
                            />
                            <p className="truncate text-sm font-semibold text-[#000000]">
                              {occ.label}
                            </p>
                          </div>
                          <p className="mt-0.5 text-xs tabular-nums text-[#595959]">
                            {occ.roleLabel} &middot; {occ.heightCm} cm &middot; {occ.weightKg} kg
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleOccupant(occ)}
                          disabled={unavailableInModel}
                          aria-pressed={seated}
                          className={`min-h-[38px] shrink-0 px-3.5 text-xs font-semibold transition-colors ${
                            unavailableInModel
                              ? "cursor-not-allowed border border-[#D8D8D8] bg-[#F2F2F2] text-[#767676]"
                              : seated
                                ? "bg-[#002C5F] text-white hover:bg-[#063162]"
                                : "border border-[#000000] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                          }`}
                        >
                          {unavailableInModel ? "5-Seat Only" : seated ? "Seated" : "+ Add"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-5">
                <div className="flex items-center justify-between text-xs text-[#595959]">
                  <span>Add physical millimeter-scaled luggage</span>
                  <span className="font-semibold tabular-nums text-[#000000]">
                    {cargoWeightKg.toFixed(1)} kg
                  </span>
                </div>

                <div className="mt-3 divide-y divide-[#D8D8D8] border-t border-[#D8D8D8]">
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
                            <p className="truncate text-sm font-medium text-[#000000]">
                              {item.name}
                            </p>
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
              </div>
            )}
          </section>
        </div>

        {/* Right Live IRL 3D Stage & Telemetry Column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Camera, HDRI Sky & Adaptive IRL FX Toolbar */}
          <div className="space-y-2.5 border border-[#D8D8D8] bg-[#FFFFFF] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1" role="group" aria-label="Camera angle presets">
                {(
                  [
                    { id: "cutaway-34", label: "3/4 View" },
                    { id: "rear-trunk", label: "Rear Trunk" },
                    { id: "top-plan", label: "Top Plan" },
                    { id: "side-profile", label: "Side Profile" },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => setCameraPreset(cam.id)}
                    className={`min-h-[36px] px-3 text-xs font-semibold transition-colors ${
                      cameraPreset === cam.id
                        ? "bg-[#444444] text-white"
                        : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F6F3F2]"
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMode((m) => (m === "cutaway" ? "exterior" : "cutaway"))}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 border px-3 text-xs font-semibold transition-colors ${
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
                  {viewMode === "cutaway" ? "X-Ray Cabin" : "Solid Body"}
                </button>

                <button
                  type="button"
                  onClick={() => setTailgateOpen((prev) => !prev)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#D8D8D8] bg-white px-3 text-xs font-semibold text-[#000000] hover:bg-[#F6F3F2]"
                >
                  Tailgate: {tailgateOpen ? "Open" : "Closed"}
                </button>
              </div>
            </div>

            {/* HDRI Sky / Lighting Environment + Adaptive IRL FX Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D8D8D8] pt-2.5">
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="HDRI Lighting Environment">
                <Sun className="mr-1 h-3.5 w-3.5 text-[#595959]" aria-hidden="true" />
                {(
                  [
                    { id: "showroom", label: "Jakarta Showroom" },
                    { id: "golden-hour", label: "Golden Hour Sky" },
                    { id: "daylight", label: "Daylight Sky" },
                  ] as const
                ).map((env) => (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => setEnvPreset(env.id)}
                    className={`min-h-[34px] px-2.5 text-xs font-semibold transition-colors ${
                      envPreset === env.id
                        ? "bg-[#002C5F] text-white"
                        : "border border-[#D8D8D8] bg-[#F6F3F2] text-[#444444] hover:text-[#000000]"
                    }`}
                  >
                    {env.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setUltraFx((prev) => !prev)}
                aria-pressed={ultraFx}
                title={
                  autoReducedGpu
                    ? "Auto-balanced for mobile or integrated GPU; toggle to test heavy FX"
                    : "Toggle N8AO, planar reflections, volumetric light, and motion blur"
                }
                className={`inline-flex min-h-[34px] items-center gap-1.5 border px-3 text-xs font-semibold transition-colors ${
                  ultraFx
                    ? "border-[#002C5F] bg-[#E6F7FB] text-[#002C5F]"
                    : "border-[#D8D8D8] bg-white text-[#595959]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                IRL Ultra FX: {ultraFx ? "ON" : autoReducedGpu ? "Auto-Off (GPU)" : "OFF"}
              </button>
            </div>
          </div>

          {/* 3D WebGL Viewport */}
          <VehicleStageCanvas
            vehicle={vehicle}
            seatConfig={effectiveSeatConfig}
            selectedCargoIds={selectedCargoIds}
            cargoCatalog={CARGO_ITEMS}
            occupants={activeOccupants}
            viewMode={viewMode}
            paintHex={paintHex}
            tailgateOpen={tailgateOpen}
            cameraPreset={cameraPreset}
            envPreset={envPreset}
            ultraFx={ultraFx}
            heightClassName="h-[440px] sm:h-[520px]"
          />

          {/* Live Fit, Payload & Family Comfort Readout */}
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

                <div className="mt-3 h-2.5 w-full bg-[#D8D8D8]">
                  <div
                    className={`h-full transition-all duration-200 ${
                      hasOverflow ? "bg-[#B91C1C]" : "bg-[#00AAD2]"
                    }`}
                    style={{
                      width: `${Math.min(100, (usedLiters / Math.max(1, capacityLiters)) * 100)}%`,
                    }}
                  />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-[#595959]">Family Seated</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                      {activeOccupants.length} / {availableSeats} Seats
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#595959]">Cargo Bay Used</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                      {usedLiters} / {capacityLiters.toLocaleString("en-US")} L
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#595959]">Total Payload</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                      {Math.round(totalPayloadKg)} kg
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#595959]">Front Frunk Bonus</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#002C5F]">
                      {vehicle.cargoLiters.frunk > 0 ? `+${vehicle.cargoLiters.frunk} L EV` : "None (ICE)"}
                    </dd>
                  </div>
                </dl>

                {hasCenterRow2Occupant && (
                  <p className="mt-3 border-t border-[#D8D8D8] pt-2.5 text-xs text-[#444444]">
                    <strong className="text-[#002C5F]">Center Row 2 Footroom Check:</strong>{" "}
                    {profile.flatFloor
                      ? `${vehicle.name} has a 100% flat EV floor, giving the middle passenger natural leg posture with zero exhaust tunnel obstruction.`
                      : `${vehicle.name} has a raised ICE exhaust center tunnel, elevating the middle passenger's feet by ~80 mm on long trips.`}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Paint Swatches + Structural Specs Strip */}
          <div className="grid grid-cols-1 gap-4 border border-[#D8D8D8] bg-[#FFFFFF] p-5 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-[#000000]">
                {vehicle.name} Engineering Specs
              </h3>
              <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[#444444]">
                <li>
                  &bull; Usable bay (W x D x H):{" "}
                  <strong className="tabular-nums text-[#000000]">
                    {bayWmm} x {bayDmm} x {bayHmm} mm
                  </strong>
                </li>
                <li>
                  &bull; Ground clearance:{" "}
                  <strong className="tabular-nums text-[#000000]">
                    {vehicle.dimensionsMm.groundClearance} mm
                  </strong>
                </li>
                <li>
                  &bull; Starting OTR Jakarta:{" "}
                  <strong className="tabular-nums text-[#000000]">
                    {formatIdr(vehicle.otrJakarta)}
                  </strong>
                </li>
              </ul>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-[#000000]">Exterior Finish</p>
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
                  href={`/tco?compare=${vehicle.id === "neira-ev" ? "zenix-hev" : vehicle.id}`}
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
          title="3D Family Cabin & IRL Rendering Disclaimer"
          body="Vehicle exterior envelopes and wheelbases match official Hyundai Indonesia specifications (NEIRA 4,830 x 1,900 x 1,760 mm; IONIQ 5 4,635 x 1,890 x 1,605 mm; STARGAZER Cartenz 4,460 x 1,780 x 1,695 mm). Occupant ergonomics, ISOFIX seat geometry, and cargo bay packing footprints are illustrative engineering approximations; verify physical seating comfort and child-seat anchor fit at an authorized HMID dealer."
        />
      </div>
    </div>
  );
}
