"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FAMILY_OCCUPANTS } from "@/data/familyOccupants";
import {
  HYUNDAI_HERO_SLIDES,
  HYUNDAI_SHOWCASE_CARS,
} from "@/data/hyundaiShowcase";
import { CARGO_ITEMS, SIMULATOR_VEHICLES, type VehicleSpec } from "@/data/vehicles";
import { formatIdr } from "@/lib/format";

const VehicleStageCanvas = dynamic(
  () =>
    import("@/components/three/VehicleStageCanvas").then((mod) => mod.VehicleStageCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] w-full flex-col items-center justify-center border border-[#D8D8D8] bg-[#ECEAE6] px-6 text-center sm:h-[460px]">
        <p className="text-sm font-semibold text-[#002C5F]">Loading sculpted 3D Hyundai studio</p>
        <p className="mt-1 text-xs text-[#595959]">
          Preparing metallic clearcoat bodywork and millimeter scale turntable
        </p>
      </div>
    ),
  }
);

const MODEL_TABS = [
  { id: "all", label: "Semua" },
  { id: "new-favorite", label: "New Favorite" },
  { id: "electrified", label: "Electrified Lifestyle" },
  { id: "family", label: "Family 7-Seat" },
] as const;

export function HomeShowcaseClient() {
  // 1. Full-bleed Key Visual Hero Carousel (exact hyundai.com/id/id kvFullWrap)
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HYUNDAI_HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const activeSlide = HYUNDAI_HERO_SLIDES[slideIdx];

  // 2. Hyundai "Model" Centered Tabbed Carousel (exact hyundai.com/id/id home-slider-models-new)
  const [modelTab, setModelTab] = useState<(typeof MODEL_TABS)[number]["id"]>("all");
  const [modelIdx, setModelIdx] = useState(0);

  const tabCars = HYUNDAI_SHOWCASE_CARS.filter((c) => c.category.includes(modelTab));
  const safeModelIdx = modelIdx % Math.max(1, tabCars.length);
  const featuredCar = tabCars[safeModelIdx] ?? HYUNDAI_SHOWCASE_CARS[0];
  const prevCar = tabCars[(safeModelIdx - 1 + tabCars.length) % tabCars.length];
  const nextCar = tabCars[(safeModelIdx + 1) % tabCars.length];

  // 3. Live Interactive Sculpted 3D Studio Preview
  const [studioModelId, setStudioModelId] = useState<string>(SIMULATOR_VEHICLES[0].id);
  const [studioViewMode, setStudioViewMode] = useState<"exterior" | "cutaway">("exterior");
  const activeStudioVehicle: VehicleSpec =
    SIMULATOR_VEHICLES.find((v) => v.id === studioModelId) ?? SIMULATOR_VEHICLES[0];
  const [selectedPaint, setSelectedPaint] = useState<string>(
    activeStudioVehicle.cabin3D?.paintOptions[1]?.hex ?? "#EAE7E1"
  );

  const handleSelectStudioVehicle = (v: VehicleSpec) => {
    setStudioModelId(v.id);
    setSelectedPaint(
      v.id === "neira-ev"
        ? "#EAE7E1"
        : (v.cabin3D?.defaultPaintHex ?? "#002C5F")
    );
  };

  return (
    <>
      {/* SECTION 1: Full-Bleed Hyundai Indonesia Key Visual Carousel (kvFullWrap) */}
      <section
        aria-label="Hyundai Indonesia Featured Vehicles"
        className="relative w-full overflow-hidden bg-[#1C1B1B]"
      >
        <div className="relative h-[520px] w-full sm:h-[580px] lg:h-[640px]">
          <img
            src={activeSlide.imageSrc}
            alt={activeSlide.imageAlt}
            className="h-full w-full object-cover object-center"
          />
          {/* Clean solid dark vignette along left/bottom edge so typography hits WCAG AAA contrast */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(28,27,27,0.82) 0%, rgba(28,27,27,0.42) 48%, rgba(28,27,27,0.12) 100%)",
            }}
            aria-hidden="true"
          />

          <div className="absolute inset-0 mx-auto flex max-w-[1280px] flex-col justify-between px-4 py-10 md:px-10 lg:py-16">
            <div className="my-auto max-w-xl text-white">
              <h1 className="text-[2rem] font-semibold leading-[1.18] tracking-[-0.02em] text-white sm:text-[2.75rem]">
                {activeSlide.title}
              </h1>
              <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[#F2F2F2]">
                {activeSlide.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href={activeSlide.primaryCtaHref}
                  className="inline-flex min-h-[48px] items-center justify-center bg-[#002C5F] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#063162]"
                >
                  {activeSlide.primaryCtaLabel}
                </Link>
                <Link
                  href={activeSlide.secondaryCtaHref}
                  className="inline-flex min-h-[48px] items-center justify-center border border-white bg-[#1C1B1B]/60 px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white hover:text-[#000000]"
                >
                  {activeSlide.secondaryCtaLabel}
                </Link>
              </div>
            </div>

            {/* Bottom Hyundai Pagination Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {HYUNDAI_HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`View slide ${idx + 1}: ${s.title}`}
                    aria-current={idx === slideIdx ? "true" : undefined}
                    className={`h-1.5 transition-all duration-200 ${
                      idx === slideIdx ? "w-10 bg-white" : "w-5 bg-white/45 hover:bg-white/75"
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? "Pause hero slideshow" : "Play hero slideshow"}
                  className="ml-2 inline-flex h-8 w-8 items-center justify-center border border-white/40 bg-[#1C1B1B]/60 text-white hover:bg-white hover:text-[#000000]"
                >
                  {isPlaying ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSlideIdx(
                      (prev) => (prev - 1 + HYUNDAI_HERO_SLIDES.length) % HYUNDAI_HERO_SLIDES.length
                    )
                  }
                  aria-label="Previous hero slide"
                  className="inline-flex h-11 w-11 items-center justify-center border border-white/40 bg-[#1C1B1B]/70 text-white transition-colors hover:bg-white hover:text-[#000000]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIdx((prev) => (prev + 1) % HYUNDAI_HERO_SLIDES.length)
                  }
                  aria-label="Next hero slide"
                  className="inline-flex h-11 w-11 items-center justify-center border border-white/40 bg-[#1C1B1B]/70 text-white transition-colors hover:bg-white hover:text-[#000000]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Exact hyundai.com/id/id Centered "Model" Showcase Carousel */}
      <section className="border-b border-[#D8D8D8] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <h2 className="text-center text-[2rem] font-semibold leading-tight text-[#000000]">
            Model
          </h2>

          {/* Exact hyundai.com/id/id Tab Strip */}
          <div
            className="mt-6 flex flex-wrap justify-center gap-1 border-b border-[#D8D8D8] pb-4"
            role="tablist"
            aria-label="Hyundai model categories"
          >
            {MODEL_TABS.map((tab) => {
              const active = modelTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setModelTab(tab.id);
                    setModelIdx(0);
                  }}
                  className={`min-h-[44px] px-5 text-sm font-semibold transition-colors duration-150 ${
                    active
                      ? "bg-[#444444] text-white"
                      : "bg-white text-[#444444] hover:bg-[#F6F3F2] hover:text-[#000000]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Centered Featured Vehicle Slider with Side Peeks */}
          <div className="mt-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            {/* Previous Car Peek */}
            <div className="hidden lg:col-span-2 lg:flex lg:flex-col lg:items-center">
              <button
                type="button"
                onClick={() =>
                  setModelIdx((prev) => (prev - 1 + tabCars.length) % tabCars.length)
                }
                className="group flex flex-col items-center p-2 text-center opacity-55 transition-opacity hover:opacity-100"
                aria-label={`Previous model: ${prevCar.name}`}
              >
                <div className="flex h-24 w-40 items-center justify-center overflow-hidden">
                  <img
                    src={prevCar.imageSrc}
                    alt=""
                    className={
                      prevCar.isPhotoCard
                        ? "h-full w-full object-cover"
                        : "h-full w-auto object-contain"
                    }
                  />
                </div>
                <span className="mt-2 text-xs font-medium text-[#444444] group-hover:text-[#002C5F]">
                  &larr; {prevCar.name}
                </span>
              </button>
            </div>

            {/* Center Stage Car */}
            <div className="flex flex-col items-center text-center lg:col-span-8">
              <div className="relative flex w-full max-w-[660px] items-center justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setModelIdx((prev) => (prev - 1 + tabCars.length) % tabCars.length)
                  }
                  aria-label="Previous model"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="mx-3 flex h-[220px] flex-1 items-center justify-center overflow-hidden sm:h-[310px]">
                  <img
                    src={featuredCar.imageSrc}
                    alt={featuredCar.name}
                    className={
                      featuredCar.isPhotoCard
                        ? "h-full w-full object-cover border border-[#D8D8D8]"
                        : "max-h-full w-auto object-contain"
                    }
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setModelIdx((prev) => (prev + 1) % tabCars.length)}
                  aria-label="Next model"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <h3 className="mt-6 text-[1.5rem] font-semibold text-[#000000]">
                {featuredCar.name}
              </h3>
              <p className="mt-1 text-base font-semibold tabular-nums text-[#002C5F]">
                Dari {featuredCar.startingPriceLabel}
              </p>
              <p className="mt-1.5 text-sm text-[#595959]">{featuredCar.specLine}</p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href={featuredCar.simHref}
                  className="inline-flex min-h-[44px] items-center justify-center bg-[#002C5F] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#063162]"
                >
                  {featuredCar.has3DSim ? "Uji Kabin 3D" : "Detail Model"}
                </Link>
                <Link
                  href={featuredCar.tcoHref}
                  className="inline-flex min-h-[44px] items-center justify-center border border-[#000000] bg-white px-7 text-sm font-semibold text-[#000000] transition-colors hover:bg-[#F2F2F2]"
                >
                  Simulasi TCO 5 Tahun
                </Link>
              </div>
            </div>

            {/* Next Car Peek */}
            <div className="hidden lg:col-span-2 lg:flex lg:flex-col lg:items-center">
              <button
                type="button"
                onClick={() => setModelIdx((prev) => (prev + 1) % tabCars.length)}
                className="group flex flex-col items-center p-2 text-center opacity-55 transition-opacity hover:opacity-100"
                aria-label={`Next model: ${nextCar.name}`}
              >
                <div className="flex h-24 w-40 items-center justify-center overflow-hidden">
                  <img
                    src={nextCar.imageSrc}
                    alt=""
                    className={
                      nextCar.isPhotoCard
                        ? "h-full w-full object-cover"
                        : "h-full w-auto object-contain"
                    }
                  />
                </div>
                <span className="mt-2 text-xs font-medium text-[#444444] group-hover:text-[#002C5F]">
                  {nextCar.name} &rarr;
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Interactive Sculpted 3D Showroom Studio (Refinement Highlight) */}
      <section className="border-b border-[#D8D8D8] bg-[#F6F3F2]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h2 className="text-[1.5rem] font-semibold leading-[1.3] text-[#000000]">
                Interactive 3D Vehicle &amp; Cabin Studio
              </h2>
              <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-[#444444]">
                Inspect millimeter-accurate 3D silhouettes of Hyundai NEIRA, IONIQ 5, and STARGAZER Cartenz. Switch between metallic showroom exterior and X-Ray cabin cutaway to inspect seat folding and family luggage space.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1" role="tablist" aria-label="Select 3D studio car">
                {SIMULATOR_VEHICLES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="tab"
                    aria-selected={v.id === activeStudioVehicle.id}
                    onClick={() => handleSelectStudioVehicle(v)}
                    className={`min-h-[44px] px-4 text-sm font-semibold transition-colors ${
                      v.id === activeStudioVehicle.id
                        ? "bg-[#444444] text-white"
                        : "border border-[#D8D8D8] bg-white text-[#444444] hover:bg-[#F2F2F2]"
                    }`}
                  >
                    {v.name.replace("Hyundai ", "")}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setStudioViewMode((m) => (m === "exterior" ? "cutaway" : "exterior"))
                }
                className={`min-h-[44px] border px-4 text-xs font-semibold transition-colors ${
                  studioViewMode === "cutaway"
                    ? "border-[#002C5F] bg-[#002C5F] text-white"
                    : "border-[#000000] bg-white text-[#000000] hover:bg-[#F2F2F2]"
                }`}
              >
                {studioViewMode === "cutaway" ? "X-Ray Cabin Active" : "View X-Ray Cabin"}
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <VehicleStageCanvas
                vehicle={activeStudioVehicle}
                seatConfig={studioViewMode === "cutaway" ? "row3-folded" : "all-up"}
                selectedCargoIds={
                  studioViewMode === "cutaway" ? ["stroller", "water-gallon", "suitcase-m"] : []
                }
                occupants={
                  studioViewMode === "cutaway"
                    ? FAMILY_OCCUPANTS.filter((o) =>
                        ["ayah", "istri", "balita-isofix"].includes(o.id)
                      )
                    : FAMILY_OCCUPANTS.filter((o) => o.id === "ayah")
                }
                cargoCatalog={CARGO_ITEMS}
                viewMode={studioViewMode}
                paintHex={selectedPaint}
                tailgateOpen={studioViewMode === "cutaway"}
                cameraPreset="cutaway-34"
                envPreset="showroom"
                ultraFx={true}
                turntable={studioViewMode === "exterior"}
                heightClassName="h-[380px] sm:h-[460px]"
              />
            </div>

            <div className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF] p-6 lg:col-span-4">
              <div>
                <h3 className="text-[1.125rem] font-semibold text-[#000000]">
                  {activeStudioVehicle.name}
                </h3>
                <p className="mt-1 text-sm text-[#595959]">{activeStudioVehicle.segment}</p>
                <p className="mt-3 text-lg font-semibold tabular-nums text-[#002C5F]">
                  {activeStudioVehicle.id === "neira-ev"
                    ? "Rp388M - Rp453M OTR Jakarta"
                    : formatIdr(activeStudioVehicle.otrJakarta)}
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-[#D8D8D8] py-4 text-xs tabular-nums">
                  <div>
                    <dt className="text-[#595959]">Length x Width</dt>
                    <dd className="mt-1 font-semibold text-[#000000]">
                      {activeStudioVehicle.dimensionsMm.length} x {activeStudioVehicle.dimensionsMm.width} mm
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#595959]">Wheelbase</dt>
                    <dd className="mt-1 font-semibold text-[#000000]">
                      {activeStudioVehicle.dimensionsMm.wheelbase} mm
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#595959]">Cargo Max</dt>
                    <dd className="mt-1 font-semibold text-[#000000]">
                      {activeStudioVehicle.cargoLiters.row23Folded.toLocaleString("en-US")} L
                      {activeStudioVehicle.cargoLiters.frunk > 0
                        ? ` + ${activeStudioVehicle.cargoLiters.frunk} L`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#595959]">Cabin Floor</dt>
                    <dd className="mt-1 font-semibold text-[#000000]">
                      {activeStudioVehicle.cabin3D?.flatFloor ? "Flat EV Floor" : "ICE Tunnel"}
                    </dd>
                  </div>
                </dl>

                {activeStudioVehicle.cabin3D && (
                  <div className="mt-5">
                    <p className="text-xs font-semibold text-[#000000]">Exterior Finish</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {activeStudioVehicle.cabin3D.paintOptions.map((opt) => (
                        <button
                          key={opt.name}
                          type="button"
                          onClick={() => setSelectedPaint(opt.hex)}
                          title={opt.name}
                          aria-label={`Paint ${opt.name}`}
                          className={`h-8 w-8 border ${
                            selectedPaint === opt.hex
                              ? "border-2 border-[#002C5F]"
                              : "border-[#B7B7B7]"
                          }`}
                          style={{ backgroundColor: opt.hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-2.5">
                <Link
                  href={`/cabin?model=${activeStudioVehicle.id}`}
                  className="inline-flex min-h-[46px] w-full items-center justify-center bg-[#002C5F] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#063162]"
                >
                  Open Full 3D Packing Simulator
                </Link>
                <Link
                  href={`/tco?compare=${activeStudioVehicle.id === "neira-ev" ? "zenix-hev" : activeStudioVehicle.id}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center border border-[#000000] bg-white px-5 text-sm font-semibold text-[#000000] transition-colors hover:bg-[#F2F2F2]"
                >
                  Calculate 5-Year Regional TCO
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
