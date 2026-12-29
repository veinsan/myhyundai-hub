"use client";

import { ChevronLeft, ChevronRight, MapPin, Pause, Phone, Play } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { CameraPreset } from "@/components/three/VehicleStageCanvas";
import { AUTHORIZED_DEALERS } from "@/data/dealers";
import { FAMILY_OCCUPANTS } from "@/data/familyOccupants";
import {
  HYUNDAI_HERO_SLIDES,
  HYUNDAI_SHOWCASE_CARS,
} from "@/data/hyundaiShowcase";
import { CARGO_ITEMS, SIMULATOR_VEHICLES, type VehicleSpec } from "@/data/vehicles";
import { formatIdr, formatNumber } from "@/lib/format";

const VehicleStageCanvas = dynamic(
  () =>
    import("@/components/three/VehicleStageCanvas").then((mod) => mod.VehicleStageCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[400px] w-full flex-col items-center justify-center border border-[#D8D8D8] bg-[#F6F3F2] px-6 text-center sm:h-[480px]">
        <p className="text-base font-semibold text-[#002C5F]">Memuat Studio 3D Hyundai</p>
        <p className="mt-1.5 text-sm text-[#444444]">
          Menyiapkan model GLB, posisi duduk keluarga, dan kamera POV
        </p>
      </div>
    ),
  }
);

const MODEL_TABS = [
  { id: "all", label: "Semua" },
  { id: "new-favorite", label: "Favorit Baru" },
  { id: "electrified", label: "Mobil Listrik (EV)" },
  { id: "family", label: "Keluarga 7-Seater" },
] as const;

const HOME_DEALER_CITIES = [
  { id: "jakarta", label: "Jakarta & BSD" },
  { id: "bandung", label: "Bandung" },
  { id: "surabaya", label: "Surabaya" },
  { id: "semarang", label: "Semarang" },
  { id: "yogyakarta", label: "Yogyakarta" },
  { id: "makassar", label: "Makassar" },
] as const;

export function HomeShowcaseClient() {
  // 1. Full-bleed Key Visual Hero Carousel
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

  // 2. Hyundai "Model" Centered Tabbed Carousel
  const [modelTab, setModelTab] = useState<(typeof MODEL_TABS)[number]["id"]>("all");
  const [modelIdx, setModelIdx] = useState(0);

  const tabCars = HYUNDAI_SHOWCASE_CARS.filter((c) => c.category.includes(modelTab));
  const safeModelIdx = modelIdx % Math.max(1, tabCars.length);
  const featuredCar = tabCars[safeModelIdx] ?? HYUNDAI_SHOWCASE_CARS[0];
  const prevCar = tabCars[(safeModelIdx - 1 + tabCars.length) % tabCars.length];
  const nextCar = tabCars[(safeModelIdx + 1) % tabCars.length];

  // 3. Live Interactive 3D & POV Studio Preview
  const [studioModelId, setStudioModelId] = useState<string>(SIMULATOR_VEHICLES[0].id);
  const [studioMode, setStudioMode] = useState<"exterior" | "cutaway" | "pov-driver">("exterior");
  const activeStudioVehicle: VehicleSpec =
    SIMULATOR_VEHICLES.find((v) => v.id === studioModelId) ?? SIMULATOR_VEHICLES[0];
  const [selectedPaint, setSelectedPaint] = useState<string>(
    activeStudioVehicle.cabin3D?.defaultPaintHex ?? "#ECEAE5"
  );

  // 4. Embedded "Temukan Dealer" Quick Finder
  const [dealerCity, setDealerCity] = useState<(typeof HOME_DEALER_CITIES)[number]["id"]>("jakarta");
  const cityDealers = AUTHORIZED_DEALERS.filter((d) => d.cityId === dealerCity);

  const handleSelectStudioVehicle = (v: VehicleSpec) => {
    setStudioModelId(v.id);
    setSelectedPaint(v.cabin3D?.defaultPaintHex ?? "#ECEAE5");
  };

  const studioCameraPreset: CameraPreset =
    studioMode === "pov-driver" ? "pov-driver" : "cutaway-34";
  const studioViewMode: "exterior" | "cutaway" =
    studioMode === "cutaway" ? "cutaway" : "exterior";

  return (
    <>
      {/* SECTION 1: Full-Bleed Hyundai Indonesia Key Visual Carousel */}
      <section
        aria-label="Model Unggulan Hyundai Indonesia"
        className="relative w-full overflow-hidden bg-[#1C1B1B]"
      >
        <div className="relative h-[540px] w-full sm:h-[600px] lg:h-[660px]">
          <img
            src={activeSlide.imageSrc}
            alt={activeSlide.imageAlt}
            className="h-full w-full object-cover object-center"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(28,27,27,0.88) 0%, rgba(28,27,27,0.52) 52%, rgba(28,27,27,0.14) 100%)",
            }}
            aria-hidden="true"
          />

          <div className="absolute inset-0 mx-auto flex max-w-[1280px] flex-col justify-between px-4 py-10 md:px-10 lg:py-16">
            <div className="my-auto max-w-xl text-white">
              <h1 className="text-[2rem] font-semibold leading-[1.18] tracking-[-0.02em] text-white sm:text-[2.75rem]">
                {activeSlide.title}
              </h1>
              <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-[#F2F2F2] sm:text-lg">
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
                  className="inline-flex min-h-[48px] items-center justify-center border border-white bg-[#1C1B1B]/70 px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white hover:text-[#000000]"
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
                    aria-label={`Lihat slide ${idx + 1}: ${s.title}`}
                    aria-current={idx === slideIdx ? "true" : undefined}
                    className={`h-1.5 transition-all duration-200 ${
                      idx === slideIdx ? "w-10 bg-white" : "w-5 bg-white/45 hover:bg-white/75"
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? "Jeda tayangan slide" : "Putar tayangan slide"}
                  className="ml-2 inline-flex h-9 w-9 items-center justify-center border border-white/40 bg-[#1C1B1B]/70 text-white hover:bg-white hover:text-[#000000]"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" aria-hidden="true" />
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
                  aria-label="Slide sebelumnya"
                  className="inline-flex h-11 w-11 items-center justify-center border border-white/40 bg-[#1C1B1B]/70 text-white transition-colors hover:bg-white hover:text-[#000000]"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIdx((prev) => (prev + 1) % HYUNDAI_HERO_SLIDES.length)
                  }
                  aria-label="Slide berikutnya"
                  className="inline-flex h-11 w-11 items-center justify-center border border-white/40 bg-[#1C1B1B]/70 text-white transition-colors hover:bg-white hover:text-[#000000]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Centered "Model" Showcase Carousel */}
      <section className="border-b border-[#D8D8D8] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <h2 className="text-center text-[2rem] font-semibold leading-tight text-[#000000]">
            Model
          </h2>

          <div
            className="mt-6 flex flex-wrap justify-center gap-1 border-b border-[#D8D8D8] pb-4"
            role="tablist"
            aria-label="Kategori model Hyundai"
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

          <div className="mt-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            {/* Previous Car Peek */}
            <div className="hidden lg:col-span-2 lg:flex lg:flex-col lg:items-center">
              <button
                type="button"
                onClick={() =>
                  setModelIdx((prev) => (prev - 1 + tabCars.length) % tabCars.length)
                }
                className="group flex flex-col items-center p-2 text-center opacity-65 transition-opacity hover:opacity-100"
                aria-label={`Model sebelumnya: ${prevCar.name}`}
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
                <span className="mt-2 text-sm font-medium text-[#444444] group-hover:text-[#002C5F]">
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
                  aria-label="Model sebelumnya"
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
                        ? "h-full w-full border border-[#D8D8D8] object-cover"
                        : "max-h-full w-auto object-contain"
                    }
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setModelIdx((prev) => (prev + 1) % tabCars.length)}
                  aria-label="Model berikutnya"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#D8D8D8] bg-white text-[#000000] hover:bg-[#F6F3F2]"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <h3 className="mt-6 text-[1.5rem] font-semibold text-[#000000]">
                {featuredCar.name}
              </h3>
              <p className="mt-1 text-lg font-semibold tabular-nums text-[#002C5F]">
                Mulai {featuredCar.startingPriceLabel} OTR Jakarta
              </p>
              <p className="mt-2 text-base text-[#444444]">{featuredCar.specLine}</p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href={featuredCar.simHref}
                  className="inline-flex min-h-[46px] items-center justify-center bg-[#002C5F] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#063162]"
                >
                  {featuredCar.has3DSim ? "Uji Kabin 3D & POV" : "Lihat Detail"}
                </Link>
                <Link
                  href={featuredCar.tcoHref}
                  className="inline-flex min-h-[46px] items-center justify-center border border-[#000000] bg-white px-7 text-sm font-semibold text-[#000000] transition-colors hover:bg-[#F2F2F2]"
                >
                  Simulasi TCO 5 Tahun
                </Link>
                <Link
                  href={`/dealers?model=${featuredCar.id}`}
                  className="inline-flex min-h-[46px] items-center justify-center border border-[#D8D8D8] bg-[#F6F3F2] px-6 text-sm font-semibold text-[#000000] transition-colors hover:border-[#002C5F]"
                >
                  Cek Stok Dealer
                </Link>
              </div>
            </div>

            {/* Next Car Peek */}
            <div className="hidden lg:col-span-2 lg:flex lg:flex-col lg:items-center">
              <button
                type="button"
                onClick={() => setModelIdx((prev) => (prev + 1) % tabCars.length)}
                className="group flex flex-col items-center p-2 text-center opacity-65 transition-opacity hover:opacity-100"
                aria-label={`Model berikutnya: ${nextCar.name}`}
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
                <span className="mt-2 text-sm font-medium text-[#444444] group-hover:text-[#002C5F]">
                  {nextCar.name} &rarr;
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Interactive 3D Vehicle, Family & Driver POV Studio */}
      <section className="border-b border-[#D8D8D8] bg-[#F6F3F2]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h2 className="text-[1.5rem] font-semibold leading-[1.3] text-[#000000]">
                Studio 3D Interaktif, Simulasi Keluarga &amp; POV Pengemudi
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-[#444444]">
                Periksa dimensi skala asli Hyundai NEIRA, IONIQ 5, dan STARGAZER Cartenz. Pindah cepat antara tampilan eksterior, kabin X-Ray, dan POV langsung dari kursi pengemudi.
              </p>
            </div>

            {/* Clean single-line controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="flex shrink-0 flex-nowrap overflow-x-auto border border-[#D8D8D8] bg-white"
                role="tablist"
                aria-label="Pilih model studio 3D"
              >
                {SIMULATOR_VEHICLES.map((v, idx) => (
                  <button
                    key={v.id}
                    type="button"
                    role="tab"
                    aria-selected={v.id === activeStudioVehicle.id}
                    onClick={() => handleSelectStudioVehicle(v)}
                    className={`min-h-[44px] shrink-0 whitespace-nowrap px-4 text-sm font-semibold transition-colors ${
                      idx > 0 ? "border-l border-[#D8D8D8]" : ""
                    } ${
                      v.id === activeStudioVehicle.id
                        ? "bg-[#444444] text-white"
                        : "bg-white text-[#444444] hover:bg-[#F2F2F2]"
                    }`}
                  >
                    {v.name.replace("Hyundai ", "")}
                  </button>
                ))}
              </div>

              <div className="flex shrink-0 flex-nowrap border border-[#002C5F] bg-white">
                {(
                  [
                    { id: "exterior", label: "Eksterior" },
                    { id: "cutaway", label: "Kabin X-Ray" },
                    { id: "pov-driver", label: "POV Pengemudi" },
                  ] as const
                ).map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setStudioMode(m.id)}
                    className={`min-h-[44px] shrink-0 whitespace-nowrap px-3.5 text-sm font-semibold transition-colors ${
                      idx > 0 ? "border-l border-[#002C5F]" : ""
                    } ${
                      studioMode === m.id
                        ? "bg-[#002C5F] text-white"
                        : "bg-white text-[#002C5F] hover:bg-[#F6F3F2]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-8">
              <VehicleStageCanvas
                vehicle={activeStudioVehicle}
                seatConfig={studioMode === "cutaway" ? "row3-folded" : "all-up"}
                selectedCargoIds={
                  studioMode === "cutaway" ? ["stroller", "water-gallon", "suitcase-m"] : []
                }
                occupants={
                  studioMode === "exterior"
                    ? FAMILY_OCCUPANTS.filter((o) => o.id === "ayah")
                    : FAMILY_OCCUPANTS.filter((o) =>
                        ["ayah", "istri", "balita-isofix"].includes(o.id)
                      )
                }
                cargoCatalog={CARGO_ITEMS}
                viewMode={studioViewMode}
                paintHex={selectedPaint}
                tailgateOpen={studioMode === "cutaway"}
                cameraPreset={studioCameraPreset}
                envPreset="showroom"
                ultraFx="auto"
                turntable={studioMode === "exterior"}
                heightClassName="h-[400px] sm:h-[480px]"
              />
            </div>

            <div className="flex flex-col justify-between border border-[#D8D8D8] bg-[#FFFFFF] p-6 lg:col-span-4">
              <div>
                <h3 className="text-xl font-semibold text-[#000000]">
                  {activeStudioVehicle.name}
                </h3>
                <p className="mt-1 text-sm text-[#444444]">{activeStudioVehicle.segment}</p>
                <p className="mt-3 text-xl font-semibold tabular-nums text-[#002C5F]">
                  {activeStudioVehicle.id === "neira-ev"
                    ? "Rp388 jt - Rp453 jt OTR Jakarta"
                    : formatIdr(activeStudioVehicle.otrJakarta)}
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-[#D8D8D8] py-4 text-sm tabular-nums">
                  <div>
                    <dt className="text-[#595959]">Panjang x Lebar</dt>
                    <dd className="mt-1 font-semibold text-[#000000]">
                      {formatNumber(activeStudioVehicle.dimensionsMm.length)} x{" "}
                      {formatNumber(activeStudioVehicle.dimensionsMm.width)} mm
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#595959]">Wheelbase</dt>
                    <dd className="mt-1 font-semibold text-[#000000]">
                      {formatNumber(activeStudioVehicle.dimensionsMm.wheelbase)} mm
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#595959]">Bagasi Maks.</dt>
                    <dd className="mt-1 font-semibold text-[#000000]">
                      {formatNumber(activeStudioVehicle.cargoLiters.row23Folded)} L
                      {activeStudioVehicle.cargoLiters.frunk > 0
                        ? ` + ${activeStudioVehicle.cargoLiters.frunk} L`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#595959]">Lantai Kabin</dt>
                    <dd className="mt-1 font-semibold text-[#000000]">
                      {activeStudioVehicle.cabin3D?.flatFloor ? "Rata (Flat EV)" : "Tunnel ICE"}
                    </dd>
                  </div>
                </dl>

                {activeStudioVehicle.cabin3D && (
                  <div className="mt-5">
                    <p className="text-sm font-semibold text-[#000000]">Pilihan Warna Bodi</p>
                    <div className="mt-2.5 flex flex-wrap gap-2.5">
                      {activeStudioVehicle.cabin3D.paintOptions.map((opt) => (
                        <button
                          key={opt.name}
                          type="button"
                          onClick={() => setSelectedPaint(opt.hex)}
                          title={opt.name}
                          aria-label={`Warna bodi ${opt.name}`}
                          className={`h-9 w-9 border ${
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
                  Buka Simulasi Keluarga &amp; POV Lengkap
                </Link>
                <Link
                  href="/powertrain"
                  className="inline-flex min-h-[44px] w-full items-center justify-center border border-[#000000] bg-white px-5 text-sm font-semibold text-[#000000] transition-colors hover:bg-[#F2F2F2]"
                >
                  Lihat Cara Kerja Mesin EV &amp; Hybrid
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Embedded "Temukan Dealer" Band */}
      <section className="border-b border-[#D8D8D8] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h2 className="text-[1.5rem] font-semibold leading-[1.3] text-[#000000]">
                Temukan Dealer &amp; Unit Test Drive Terdekat
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-[#444444]">
                Cari dealer resmi PT Hyundai Motors Indonesia yang menyediakan unit display dan Test Drive Hyundai NEIRA, IONIQ 5, SANTA FE Hybrid, serta STARGAZER Cartenz di enam kota.
              </p>
            </div>

            <div
              className="flex shrink-0 flex-nowrap overflow-x-auto border border-[#D8D8D8] bg-white"
              role="tablist"
              aria-label="Filter dealer terdekat berdasarkan kota"
            >
              {HOME_DEALER_CITIES.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={dealerCity === c.id}
                  onClick={() => setDealerCity(c.id)}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap px-4 text-sm font-semibold transition-colors ${
                    idx > 0 ? "border-l border-[#D8D8D8]" : ""
                  } ${
                    dealerCity === c.id
                      ? "bg-[#444444] text-white"
                      : "bg-white text-[#444444] hover:bg-[#F6F3F2]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {cityDealers.map((dealer) => (
              <div
                key={dealer.id}
                className="flex flex-col justify-between border border-[#D8D8D8] bg-[#F6F3F2] p-6"
              >
                <div>
                  <h3 className="text-lg font-semibold text-[#000000]">{dealer.name}</h3>
                  <p className="mt-1 text-sm font-medium text-[#002C5F]">{dealer.area}</p>
                  <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-[#444444]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#595959]" aria-hidden="true" />
                    <span>{dealer.address}</span>
                  </p>
                  <p className="mt-2.5 flex items-center gap-2 text-sm font-semibold tabular-nums text-[#002C5F]">
                    <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <a href={dealer.phoneHref} className="hover:underline">
                      {dealer.phone}
                    </a>
                  </p>
                  <p className="mt-3 text-sm text-[#444444]">
                    <strong className="text-[#000000]">Unit Test Drive:</strong>{" "}
                    {dealer.testDriveUnits.join(", ")}
                  </p>
                </div>

                <div className="mt-6 flex gap-2.5">
                  <Link
                    href="/dealers"
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center bg-[#002C5F] px-4 text-sm font-semibold text-white hover:bg-[#063162]"
                  >
                    Cek Slot &amp; Garansi
                  </Link>
                  <a
                    href={dealer.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center justify-center border border-[#000000] bg-white px-4 text-sm font-semibold text-[#000000] hover:bg-[#F2F2F2]"
                  >
                    Maps
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
