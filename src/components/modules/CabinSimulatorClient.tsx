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
  UserCheck,
  Users,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { computeCargoPlacement } from "@/components/three/cargoPlacement";
import type { OccupantDisplayStyle } from "@/components/three/FamilyOccupants3D";
import type { EnvironmentPresetId } from "@/components/three/IrlPostEffects";
import {
  detectLowPowerGpu,
  isInteriorPovPreset,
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
import { formatIdr, formatNumber } from "@/lib/format";

const VehicleStageCanvas = dynamic(
  () =>
    import("@/components/three/VehicleStageCanvas").then((mod) => mod.VehicleStageCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[480px] w-full flex-col items-center justify-center border border-[#D8D8D8] bg-[#F6F3F2] px-6 text-center sm:h-[560px]">
        <p className="text-base font-semibold text-[#002C5F]">
          Menyiapkan Studio Kabin 3D &amp; Simulasi Keluarga
        </p>
        <p className="mt-1.5 text-sm text-[#444444]">
          Memuat model Blender GLB, figur penumpang, dan kamera POV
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
  const [occupantStyle, setOccupantStyle] = useState<OccupantDisplayStyle>("realistic");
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
      if (cameraPreset === "pov-row3") {
        setCameraPreset("pov-row2");
      }
      const hadRow3People = selectedOccupantIds.some(
        (id) => FAMILY_OCCUPANTS.find((o) => o.id === id)?.row === 3
      );
      if (hadRow3People) {
        setSelectedOccupantIds((prev) =>
          prev.filter((id) => FAMILY_OCCUPANTS.find((o) => o.id === id)?.row !== 3)
        );
        setInterlockNotice(
          `${nextVehicle.name} berkapasitas 5 penumpang (2 baris). Penumpang Baris 3 dilepas otomatis; pilih Hyundai NEIRA 7-seater untuk menguji Baris 3.`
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
        `${displaced.length} anggota keluarga pada baris kursi yang dilipat diturunkan otomatis demi keselamatan.`
      );
    }
  };

  const handleCameraPresetChange = (nextPreset: CameraPreset) => {
    if (nextPreset === "pov-row3" && profile.rows < 3) {
      setInterlockNotice(
        `${vehicle.name} hanya memiliki 2 baris kursi. Pilih NEIRA atau STARGAZER untuk mencoba POV Baris 3.`
      );
      return;
    }
    if (nextPreset === "pov-row3" && effectiveSeatConfig !== "all-up") {
      setSeatConfig("all-up");
    }
    if (nextPreset === "pov-row2" && effectiveSeatConfig === "row2-3-folded") {
      setSeatConfig(profile.rows === 3 ? "row3-folded" : "all-up");
    }
    setCameraPreset(nextPreset);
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
        `${vehicle.name} hanya memiliki 2 baris kursi (maksimal 5 penumpang). Pilih Hyundai NEIRA atau STARGAZER Cartenz untuk mendudukkan ${occ.label} di Baris 3.`
      );
      return;
    }

    if (occ.row === 3 && effectiveSeatConfig !== "all-up") {
      setSeatConfig("all-up");
      setInterlockNotice(`Kursi Baris 3 ditegakkan otomatis untuk ${occ.label}.`);
    } else if (occ.row === 2 && effectiveSeatConfig === "row2-3-folded") {
      setSeatConfig(profile.rows === 3 ? "row3-folded" : "all-up");
      setInterlockNotice(`Kursi Baris 2 ditegakkan otomatis untuk ${occ.label}.`);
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
        `Skenario ${preset.label} disesuaikan untuk ${vehicle.name} (5 penumpang). Penumpang Baris 3 memerlukan NEIRA atau STARGAZER Cartenz 7-seater.`
      );
    }

    setSeatConfig(validSeat);
    setSelectedOccupantIds(validOccupants);
    setSelectedCargoIds(preset.cargoIds);
    setCameraPreset("cutaway-34");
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
  const inPov = isInteriorPovPreset(cameraPreset);

  const fitVerdict = hasOverflow
    ? effectiveSeatConfig === "all-up" && profile.rows === 3
      ? "Kargo melebihi ruang di belakang Baris 3. Lipat Baris 3 (maks. 5 penumpang) atau pindahkan tas kecil ke frunk EV 22 L."
      : effectiveSeatConfig !== "row2-3-folded"
        ? "Muatan melebihi area bagasi aktif. Lipat baris kursi berikutnya atau kurangi barang."
        : "Muatan melampaui kapasitas maksimum bagasi. Kurangi satu atau beberapa barang."
    : usedLiters === 0
      ? `${activeOccupants.length} anggota keluarga duduk di kabin. Tambahkan barang untuk menguji kapasitas bagasi.`
      : utilizationPct >= 82
        ? `Ruang cukup padat dengan ${activeOccupants.length} penumpang. Seluruh barang tetap muat di dalam bagasi.`
        : `Muat dengan lega bersama ${activeOccupants.length} anggota keluarga dan masih tersisa ruang cadangan.`;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-10">
      {/* Header & Single-Line Vehicle Switcher */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#D8D8D8] pb-8 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h1 className="text-[2rem] font-semibold leading-tight text-[#000000]">
            Simulasi Kabin 3D, Keluarga &amp; POV Pengemudi
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-[#444444]">
            Tempatkan anggota keluarga di dalam model Hyundai 3D, masuk ke sudut pandang POV pengemudi dan penumpang, lipat kursi Baris 2 serta Baris 3, lalu uji kapasitas bagasi sebelum datang ke dealer.
          </p>
        </div>

        <div
          className="flex shrink-0 flex-nowrap overflow-x-auto border border-[#D8D8D8] bg-white"
          role="tablist"
          aria-label="Pilih kendaraan 3D"
        >
          {SIMULATOR_VEHICLES.map((v, idx) => {
            const selected = v.id === vehicle.id;
            return (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleVehicleSwitch(v)}
                className={`min-h-[46px] shrink-0 whitespace-nowrap px-4 text-sm font-semibold transition-colors duration-150 ${
                  idx > 0 ? "border-l border-[#D8D8D8]" : ""
                } ${
                  selected
                    ? "bg-[#002C5F] text-white"
                    : "bg-white text-[#444444] hover:bg-[#F6F3F2] hover:text-[#000000]"
                }`}
              >
                {v.name.replace("Hyundai ", "")} ({v.seats}P)
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Real-Life Indonesian Family Trip Scenarios */}
      <div className="mt-6 border border-[#D8D8D8] bg-[#F6F3F2] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#002C5F]">
            Skenario Cepat Perjalanan Keluarga Indonesia
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedOccupantIds(["ayah"]);
              setSelectedCargoIds([]);
              setInterlockNotice(null);
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#B7B7B7] bg-white px-3.5 text-sm font-medium text-[#444444] hover:border-[#000000] hover:text-[#000000]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset ke Pengemudi Saja
          </button>
        </div>
        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FAMILY_SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyFamilyScenario(preset)}
              className="flex flex-col border border-[#D8D8D8] bg-white p-4 text-left transition-colors hover:border-[#002C5F]"
            >
              <span className="text-sm font-semibold text-[#000000]">{preset.label}</span>
              <span className="mt-1.5 text-sm leading-relaxed text-[#444444]">{preset.subtitle}</span>
            </button>
          ))}
        </div>
      </div>

      {interlockNotice && (
        <div
          role="status"
          className="mt-4 border border-[#002C5F] bg-[#F6F3F2] px-5 py-3.5 text-sm font-medium text-[#002C5F]"
        >
          {interlockNotice}
        </div>
      )}

      {/* Main 2-Column Equal-Height Aligned Simulator Grid */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left Control Column */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Seat Configuration Panel */}
          <section className="border border-[#D8D8D8] bg-[#FFFFFF] p-6">
            <h2 className="text-lg font-semibold text-[#000000]">
              Konfigurasi Pelipatan Kursi
            </h2>
            <p className="mt-1 text-sm text-[#444444]">
              Sandaran kursi 3D otomatis menyesuaikan posisi duduk anggota keluarga.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => handleSeatConfigChange("all-up")}
                aria-pressed={effectiveSeatConfig === "all-up"}
                className={`flex min-h-[48px] items-center justify-between border px-4 py-2.5 text-left text-sm transition-colors duration-150 ${
                  effectiveSeatConfig === "all-up"
                    ? "border-[#444444] bg-[#444444] text-white"
                    : "border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                }`}
              >
                <span className="font-semibold">
                  {profile.rows === 3 ? "Semua 3 Baris Tegak" : "Semua 2 Baris Tegak"}
                </span>
                <span className="text-sm tabular-nums">
                  {profile.seatsByConfig["all-up"]} kursi &middot; {vehicle.cargoLiters.allUp} L
                </span>
              </button>

              {profile.rows === 3 && (
                <button
                  type="button"
                  onClick={() => handleSeatConfigChange("row3-folded")}
                  aria-pressed={effectiveSeatConfig === "row3-folded"}
                  className={`flex min-h-[48px] items-center justify-between border px-4 py-2.5 text-left text-sm transition-colors duration-150 ${
                    effectiveSeatConfig === "row3-folded"
                      ? "border-[#444444] bg-[#444444] text-white"
                      : "border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                  }`}
                >
                  <span className="font-semibold">Baris 3 Dilipat Rata</span>
                  <span className="text-sm tabular-nums">
                    {profile.seatsByConfig["row3-folded"]} kursi &middot; {vehicle.cargoLiters.row3Folded} L
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSeatConfigChange("row2-3-folded")}
                aria-pressed={effectiveSeatConfig === "row2-3-folded"}
                className={`flex min-h-[48px] items-center justify-between border px-4 py-2.5 text-left text-sm transition-colors duration-150 ${
                  effectiveSeatConfig === "row2-3-folded"
                    ? "border-[#444444] bg-[#444444] text-white"
                    : "border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                }`}
              >
                <span className="font-semibold">
                  {profile.rows === 3 ? "Baris 2 & 3 Dilipat Rata" : "Baris 2 Dilipat Rata"}
                </span>
                <span className="text-sm tabular-nums">
                  {profile.seatsByConfig["row2-3-folded"]} kursi &middot;{" "}
                  {formatNumber(vehicle.cargoLiters.row23Folded)} L
                </span>
              </button>
            </div>
          </section>

          {/* Tabbed Family Occupants & Cargo Picker */}
          <section className="flex flex-1 flex-col border border-[#D8D8D8] bg-[#FFFFFF]">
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
                Keluarga ({activeOccupants.length}/{vehicle.seats})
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
                Bagasi ({selectedCargoIds.length}/10)
              </button>
            </div>

            {activeControlTab === "family" ? (
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                    <span className="text-sm font-medium text-[#444444]">
                      Tampilan Penumpang ({occupantsWeightKg} kg)
                    </span>
                    <div className="inline-flex border border-[#D8D8D8]">
                      <button
                        type="button"
                        onClick={() => setOccupantStyle("realistic")}
                        className={`min-h-[34px] px-3 text-xs font-semibold ${
                          occupantStyle === "realistic"
                            ? "bg-[#002C5F] text-white"
                            : "bg-white text-[#444444] hover:bg-[#F6F3F2]"
                        }`}
                      >
                        3D Realistis
                      </button>
                      <button
                        type="button"
                        onClick={() => setOccupantStyle("silhouette")}
                        className={`min-h-[34px] border-l border-[#D8D8D8] px-3 text-xs font-semibold ${
                          occupantStyle === "silhouette"
                            ? "bg-[#002C5F] text-white"
                            : "bg-white text-[#444444] hover:bg-[#F6F3F2]"
                        }`}
                      >
                        Siluet X-Ray
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-[#D8D8D8] border-t border-[#D8D8D8]">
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
                                className="h-3.5 w-3.5 shrink-0 border border-[#B7B7B7]"
                                style={{ backgroundColor: occ.shirtHex }}
                                aria-hidden="true"
                              />
                              <p className="truncate text-base font-semibold text-[#000000]">
                                {occ.label}
                              </p>
                            </div>
                            <p className="mt-0.5 text-sm tabular-nums text-[#595959]">
                              {occ.roleLabel} &middot; {occ.heightCm} cm &middot; {occ.weightKg} kg
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleOccupant(occ)}
                            disabled={unavailableInModel}
                            aria-pressed={seated}
                            className={`min-h-[40px] shrink-0 px-4 text-sm font-semibold transition-colors ${
                              unavailableInModel
                                ? "cursor-not-allowed border border-[#D8D8D8] bg-[#F2F2F2] text-[#666666]"
                                : seated
                                  ? "bg-[#002C5F] text-white hover:bg-[#063162]"
                                  : "border border-[#000000] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                            }`}
                          >
                            {unavailableInModel ? "Khusus 7-Seater" : seated ? "Duduk" : "+ Tambah"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-5 border-t border-[#D8D8D8] pt-4 text-sm text-[#444444]">
                  Ingin melihat cara kerja mesin atau mencoba langsung di showroom?{" "}
                  <Link href="/dealers" className="font-semibold text-[#002C5F] hover:underline">
                    Cari dealer terdekat &rarr;
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between pb-3 text-sm text-[#444444]">
                    <span>Barang bawaan keluarga berskala milimeter</span>
                    <span className="font-semibold tabular-nums text-[#000000]">
                      {cargoWeightKg.toFixed(1).replace(".", ",")} kg
                    </span>
                  </div>

                  <div className="divide-y divide-[#D8D8D8] border-t border-[#D8D8D8]">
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
                                className="h-3.5 w-3.5 shrink-0 border border-[#B7B7B7]"
                                style={{ backgroundColor: item.colorHex }}
                                aria-hidden="true"
                              />
                              <p className="truncate text-base font-semibold text-[#000000]">
                                {item.name}
                              </p>
                            </div>
                            <p className="mt-0.5 text-sm tabular-nums text-[#595959]">
                              {item.volumeLiters} L &middot; {item.dimensionsMm.width}x
                              {item.dimensionsMm.depth}x{item.dimensionsMm.height} mm
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              disabled={count === 0}
                              aria-label={`Kurangi ${item.name}`}
                              className="inline-flex h-10 w-10 items-center justify-center border border-[#D8D8D8] bg-white text-[#000000] transition-colors hover:bg-[#F2F2F2] disabled:cursor-not-allowed disabled:opacity-40"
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
                              aria-label={`Tambah ${item.name}`}
                              className="inline-flex h-10 w-10 items-center justify-center border border-[#002C5F] bg-[#002C5F] text-white transition-colors hover:bg-[#063162] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Live 3D Stage & Telemetry Column */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* Camera Angles + Interior Driver/Passenger POV Toolbar */}
          <div className="space-y-3 border border-[#D8D8D8] bg-[#FFFFFF] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1" role="group" aria-label="Sudut kamera eksterior">
                {(
                  [
                    { id: "cutaway-34", label: "Sudut 3/4" },
                    { id: "rear-trunk", label: "Bagasi Belakang" },
                    { id: "top-plan", label: "Tampak Atas" },
                    { id: "side-profile", label: "Samping" },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => handleCameraPresetChange(cam.id)}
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

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (inPov) setCameraPreset("cutaway-34");
                    setViewMode((m) => (m === "cutaway" ? "exterior" : "cutaway"));
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 border px-3 text-xs font-semibold transition-colors ${
                    !inPov && viewMode === "cutaway"
                      ? "border-[#002C5F] bg-[#002C5F] text-white"
                      : "border-[#000000] bg-white text-[#000000] hover:bg-[#F2F2F2]"
                  }`}
                >
                  {!inPov && viewMode === "cutaway" ? (
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {!inPov && viewMode === "cutaway" ? "Kabin X-Ray" : "Bodi Penuh"}
                </button>

                <button
                  type="button"
                  onClick={() => setTailgateOpen((prev) => !prev)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#D8D8D8] bg-white px-3 text-xs font-semibold text-[#000000] hover:bg-[#F6F3F2]"
                >
                  Pintu Bagasi: {tailgateOpen ? "Terbuka" : "Tertutup"}
                </button>
              </div>
            </div>

            {/* First-Person Driver & Passenger POV Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D8D8D8] pt-3">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sudut pandang POV kabin">
                <span className="inline-flex items-center gap-1 pr-1 text-xs font-semibold text-[#002C5F]">
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  POV Kabin:
                </span>
                {(
                  [
                    { id: "pov-driver", label: "POV Pengemudi" },
                    { id: "pov-front-passenger", label: "POV Penumpang Depan" },
                    { id: "pov-row2", label: "POV Baris 2" },
                    { id: "pov-row3", label: "POV Baris 3" },
                  ] as const
                ).map((pov) => {
                  const disabled = pov.id === "pov-row3" && profile.rows < 3;
                  return (
                    <button
                      key={pov.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleCameraPresetChange(pov.id)}
                      className={`min-h-[36px] px-3 text-xs font-semibold transition-colors ${
                        disabled
                          ? "cursor-not-allowed border border-[#D8D8D8] bg-[#F2F2F2] text-[#666666]"
                          : cameraPreset === pov.id
                            ? "bg-[#002C5F] text-white"
                            : "border border-[#002C5F] bg-white text-[#002C5F] hover:bg-[#F6F3F2]"
                      }`}
                    >
                      {pov.label}
                    </button>
                  );
                })}
              </div>
              {inPov && (
                <p className="text-xs text-[#444444]">
                  Kamera terkunci di posisi duduk: geser kiri/kanan atau tekan tombol panah &larr; / &rarr; (zoom dinonaktifkan).
                </p>
              )}
            </div>

            {/* HDRI Sky / Lighting Environment + Adaptive IRL FX Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D8D8D8] pt-3">
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Pencahayaan HDRI">
                <Sun className="mr-1 h-4 w-4 text-[#595959]" aria-hidden="true" />
                {(
                  [
                    { id: "showroom", label: "Showroom Jakarta" },
                    { id: "golden-hour", label: "Senja (Golden Hour)" },
                    { id: "daylight", label: "Siang Cerah" },
                  ] as const
                ).map((env) => (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => setEnvPreset(env.id)}
                    className={`min-h-[36px] px-3 text-xs font-semibold transition-colors ${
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
                className={`inline-flex min-h-[36px] items-center gap-1.5 border px-3 text-xs font-semibold transition-colors ${
                  ultraFx
                    ? "border-[#002C5F] bg-[#E6F7FB] text-[#002C5F]"
                    : "border-[#D8D8D8] bg-white text-[#444444]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                IRL Ultra FX: {ultraFx ? "Aktif" : autoReducedGpu ? "Otomatis Mati (GPU)" : "Nonaktif"}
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
            occupantDisplayStyle={occupantStyle}
            viewMode={viewMode}
            paintHex={paintHex}
            tailgateOpen={tailgateOpen}
            cameraPreset={cameraPreset}
            envPreset={envPreset}
            ultraFx={ultraFx}
            heightClassName="h-[460px] sm:h-[540px]"
          />

          {/* Live Fit, Payload & Family Comfort Readout */}
          <div
            className={`border p-6 ${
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
                  className={`text-base font-semibold leading-snug ${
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
                    <dt className="text-sm text-[#595959]">Penumpang Duduk</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                      {activeOccupants.length} / {availableSeats} Kursi
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#595959]">Bagasi Terpakai</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                      {usedLiters} / {formatNumber(capacityLiters)} L
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#595959]">Total Beban</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#000000]">
                      {Math.round(totalPayloadKg)} kg
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-[#595959]">Frunk Depan</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums text-[#002C5F]">
                      {vehicle.cargoLiters.frunk > 0 ? `+${vehicle.cargoLiters.frunk} L EV` : "Tidak Ada (ICE)"}
                    </dd>
                  </div>
                </dl>

                {hasCenterRow2Occupant && (
                  <p className="mt-4 border-t border-[#D8D8D8] pt-3.5 text-sm leading-relaxed text-[#444444]">
                    <strong className="text-[#002C5F]">Cek Ruang Kaki Tengah Baris 2:</strong>{" "}
                    {profile.flatFloor
                      ? `${vehicle.name} memiliki lantai EV rata 100% sehingga penumpang tengah duduk alami tanpa halangan tonjolan knalpot.`
                      : `${vehicle.name} memiliki tunnel knalpot ICE yang menaikkan posisi telapak kaki penumpang tengah sekitar 80 mm saat perjalanan jauh.`}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Paint Swatches + Structural Specs Strip */}
          <div className="grid grid-cols-1 gap-5 border border-[#D8D8D8] bg-[#FFFFFF] p-6 sm:grid-cols-2">
            <div>
              <h3 className="text-base font-semibold text-[#000000]">
                Spesifikasi Dimensi {vehicle.name}
              </h3>
              <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[#444444]">
                <li>
                  &bull; Ruang bagasi aktif (L x P x T):{" "}
                  <strong className="tabular-nums text-[#000000]">
                    {formatNumber(bayWmm)} x {formatNumber(bayDmm)} x {formatNumber(bayHmm)} mm
                  </strong>
                </li>
                <li>
                  &bull; Ground clearance:{" "}
                  <strong className="tabular-nums text-[#000000]">
                    {vehicle.dimensionsMm.groundClearance} mm
                  </strong>
                </li>
                <li>
                  &bull; Harga acuan OTR Jakarta:{" "}
                  <strong className="tabular-nums text-[#000000]">
                    {formatIdr(vehicle.otrJakarta)}
                  </strong>
                </li>
              </ul>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <p className="text-sm font-semibold text-[#000000]">Pilihan Warna Bodi</p>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {profile.paintOptions.map((opt) => (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => setPaintHex(opt.hex)}
                      title={opt.name}
                      aria-label={`Warna bodi ${opt.name}`}
                      className={`h-9 w-9 border ${
                        paintHex === opt.hex
                          ? "border-2 border-[#002C5F]"
                          : "border-[#B7B7B7]"
                      }`}
                      style={{ backgroundColor: opt.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Link
                  href={`/tco?compare=${vehicle.id === "neira-ev" ? "zenix-hev" : vehicle.id}`}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center bg-[#002C5F] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#063162]"
                >
                  Bandingkan TCO 5 Thn &rarr;
                </Link>
                <Link
                  href={`/dealers?model=${vehicle.id}`}
                  className="inline-flex min-h-[44px] items-center justify-center border border-[#000000] bg-white px-4 text-sm font-semibold text-[#000000] transition-colors hover:bg-[#F2F2F2]"
                >
                  Test Drive
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <DisclaimerBar
          title="Catatan Simulasi Kabin 3D, POV & Kapasitas Bagasi"
          body="Dimensi bodi luar dan wheelbase mengikuti spesifikasi resmi Hyundai Indonesia (NEIRA 4.830 x 1.900 x 1.760 mm; IONIQ 5 4.635 x 1.890 x 1.605 mm; STARGAZER Cartenz 4.460 x 1.780 x 1.695 mm). Ergonomi penumpang, garis pandang POV, dan susunan bagasi merupakan aproksimasi teknik ilustratif; uji kenyamanan duduk dan pemasangan kursi anak secara langsung di dealer resmi HMID."
        />
      </div>
    </div>
  );
}
