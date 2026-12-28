export type PowertrainType = "EV" | "HEV" | "ICE";

export type SeatConfiguration = "all-up" | "row3-folded" | "row2-3-folded";

export interface VehicleDimensionsMm {
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  groundClearance: number;
}

export interface CargoBayCapacityLiters {
  allUp: number;
  row3Folded: number;
  row23Folded: number;
  frunk: number;
}

export interface Cabin3DProfile {
  bodyStyle: "suv-3row" | "crossover-2row" | "mpv-3row";
  rows: 2 | 3;
  seatsByConfig: Record<SeatConfiguration, number>;
  /** Internal cargo bay usable floor dimensions in mm [width, height, depth] */
  bayMmByConfig: Record<SeatConfiguration, [number, number, number]>;
  defaultPaintHex: string;
  paintOptions: { name: string; hex: string }[];
  flatFloor: boolean;
}

export interface VehicleSpec {
  id: string;
  brand: "Hyundai" | "Toyota";
  name: string;
  trim: string;
  segment: string;
  powertrain: PowertrainType;
  featuredInShowcase: boolean;
  has3DSimulator: boolean;
  otrJakarta: number;
  otrRangeLabel: string;
  njkbEstimate: number;
  seats: number;
  batteryKwh?: number;
  rangeKm?: number;
  efficiencyKmPerUnit: number; // km/kWh for EV, km/L for ICE/HEV
  efficiencyUnitLabel: string;
  annualMaintenanceIdr: number;
  fiveYearMaintenanceIdr: number;
  dimensionsMm: VehicleDimensionsMm;
  cargoLiters: CargoBayCapacityLiters;
  tkdnClaimLabel?: string;
  b2gEligibleNote?: string;
  highlights: string[];
  sourceNote: string;
  cabin3D?: Cabin3DProfile;
}

export interface CargoItemSpec {
  id: string;
  name: string;
  category: "Family" | "Travel" | "Daily";
  volumeLiters: number;
  weightKg: number;
  /** Physical footprint in millimeters */
  dimensionsMm: { width: number; height: number; depth: number };
  colorHex: string;
  accentHex: string;
  shape: "stroller" | "gallon" | "suitcase-m" | "suitcase-l" | "groceries" | "cooler";
  description: string;
}

export const VEHICLES: VehicleSpec[] = [
  {
    id: "neira-ev",
    brand: "Hyundai",
    name: "Hyundai NEIRA",
    trim: "Style / Prime (Midpoint)",
    segment: "3-Row Family EV SUV",
    powertrain: "EV",
    featuredInShowcase: true,
    has3DSimulator: true,
    otrJakarta: 418_000_000,
    otrRangeLabel: "Rp388M - Rp453M OTR Jakarta",
    njkbEstimate: 400_000_000,
    seats: 7,
    batteryKwh: 51.4,
    rangeKm: 460,
    efficiencyKmPerUnit: 7.8,
    efficiencyUnitLabel: "7.8 km/kWh (51.4 kWh pack)",
    annualMaintenanceIdr: 1_150_000,
    fiveYearMaintenanceIdr: 5_750_000,
    dimensionsMm: {
      length: 4830,
      width: 1900,
      height: 1760,
      wheelbase: 2805,
      groundClearance: 200,
    },
    cargoLiters: {
      allUp: 245,
      row3Folded: 720,
      row23Folded: 1760,
      frunk: 22,
    },
    tkdnClaimLabel: "80% TKDN + 15% BMP (HMID company claim; pending official Kemenperin certificate)",
    b2gEligibleNote:
      "Illustrative eligibility for up to 25% government tender price preference under Perpres 46/2025 for procurements above Rp1 billion once TKDN certification is formally verified.",
    highlights: [
      "True 3-row 7-seat EV SUV assembled at HMMI Cikarang",
      "200 mm ground clearance tuned for Indonesian urban and flood-prone roads",
      "Modular battery pack with Bluelink per-module SoH diagnostics and 22 L frunk",
    ],
    sourceNote: "HMID GAW 2026 launch disclosures (Essential Rp388M, Style Rp408M, Prime Rp448M-Rp453M OTR Jakarta); cargo volumes illustrative based on 4,830 mm 3-row SUV envelope.",
    cabin3D: {
      bodyStyle: "suv-3row",
      rows: 3,
      seatsByConfig: { "all-up": 7, "row3-folded": 5, "row2-3-folded": 2 },
      bayMmByConfig: {
        "all-up": [1260, 860, 480],
        "row3-folded": [1260, 880, 1220],
        "row2-3-folded": [1260, 900, 2080],
      },
      defaultPaintHex: "#ECEAE5",
      paintOptions: [
        { name: "Creamy White Pearl", hex: "#ECEAE5" },
        { name: "Hyundai Deep Blue", hex: "#002C5F" },
        { name: "Titan Gray Metallic", hex: "#5A6068" },
        { name: "Midnight Black", hex: "#1E2024" },
      ],
      flatFloor: true,
    },
  },
  {
    id: "ioniq5",
    brand: "Hyundai",
    name: "Hyundai IONIQ 5",
    trim: "Prime Long Range",
    segment: "Flagship E-GMP Electric Crossover",
    powertrain: "EV",
    featuredInShowcase: true,
    has3DSimulator: true,
    otrJakarta: 851_500_000,
    otrRangeLabel: "Rp809M - Rp925.6M OTR Jakarta",
    njkbEstimate: 685_000_000,
    seats: 5,
    batteryKwh: 72.6,
    rangeKm: 481,
    efficiencyKmPerUnit: 6.4,
    efficiencyUnitLabel: "6.4 km/kWh (72.6 kWh pack)",
    annualMaintenanceIdr: 1_350_000,
    fiveYearMaintenanceIdr: 6_750_000,
    dimensionsMm: {
      length: 4635,
      width: 1890,
      height: 1605,
      wheelbase: 3000,
      groundClearance: 160,
    },
    cargoLiters: {
      allUp: 527,
      row3Folded: 527,
      row23Folded: 1587,
      frunk: 57,
    },
    highlights: [
      "3,000 mm E-GMP wheelbase with completely flat cabin floor",
      "527 L rear luggage bay (up to 1,587 L folded) plus 57 L front trunk",
      "Ultra-fast 800V charging architecture and Vehicle-to-Load (V2L)",
    ],
    sourceNote: "Hyundai Indonesia official specifications (hyundai.com/id/id, 2026 OTR Jakarta).",
    cabin3D: {
      bodyStyle: "crossover-2row",
      rows: 2,
      seatsByConfig: { "all-up": 5, "row3-folded": 5, "row2-3-folded": 2 },
      bayMmByConfig: {
        "all-up": [1240, 740, 1020],
        "row3-folded": [1240, 740, 1020],
        "row2-3-folded": [1240, 780, 1860],
      },
      defaultPaintHex: "#C7CDD3",
      paintOptions: [
        { name: "Gravity Gold Matte", hex: "#B9B2A2" },
        { name: "Cyber Gray Metallic", hex: "#C7CDD3" },
        { name: "Atlas White", hex: "#ECECEB" },
        { name: "Abyss Black Pearl", hex: "#1B1D21" },
      ],
      flatFloor: true,
    },
  },
  {
    id: "kona-ev",
    brand: "Hyundai",
    name: "The All-New KONA Electric",
    trim: "Style / Prime",
    segment: "Compact Urban EV SUV",
    powertrain: "EV",
    featuredInShowcase: true,
    has3DSimulator: false,
    otrJakarta: 565_250_000,
    otrRangeLabel: "From Rp565.25M OTR Jakarta",
    njkbEstimate: 460_000_000,
    seats: 5,
    batteryKwh: 48.9,
    rangeKm: 448,
    efficiencyKmPerUnit: 7.4,
    efficiencyUnitLabel: "7.4 km/kWh (48.9-66 kWh)",
    annualMaintenanceIdr: 1_200_000,
    fiveYearMaintenanceIdr: 6_000_000,
    dimensionsMm: {
      length: 4355,
      width: 1825,
      height: 1575,
      wheelbase: 2660,
      groundClearance: 151,
    },
    cargoLiters: {
      allUp: 466,
      row3Folded: 466,
      row23Folded: 1300,
      frunk: 27,
    },
    highlights: [
      "Locally produced EV battery cells from HLI Green Power Karawang",
      "466 L rear cargo expanding to 1,300 L with 2nd row folded",
      "Bluelink connected car suite and indoor V2L power outlet",
    ],
    sourceNote: "Hyundai Indonesia official specifications (hyundai.com/id/id, 2026 OTR Jakarta).",
  },
  {
    id: "stargazer-cartenz",
    brand: "Hyundai",
    name: "Hyundai STARGAZER Cartenz",
    trim: "Prime 1.5 iVT",
    segment: "7-Seat Family Petrol MPV",
    powertrain: "ICE",
    featuredInShowcase: true,
    has3DSimulator: true,
    otrJakarta: 318_000_000,
    otrRangeLabel: "Rp241.4M - Rp318M OTR Jakarta",
    njkbEstimate: 245_000_000,
    seats: 7,
    efficiencyKmPerUnit: 13.5,
    efficiencyUnitLabel: "13.5 km/L Pertamax (combined)",
    annualMaintenanceIdr: 3_600_000,
    fiveYearMaintenanceIdr: 18_000_000,
    dimensionsMm: {
      length: 4460,
      width: 1780,
      height: 1695,
      wheelbase: 2780,
      groundClearance: 195,
    },
    cargoLiters: {
      allUp: 200,
      row3Folded: 585,
      row23Folded: 1420,
      frunk: 0,
    },
    highlights: [
      "Smartstream 1.5L MPI petrol engine with iVT automatic transmission",
      "200 L cargo behind row 3, expanding to 585 L with row 3 folded flat",
      "Over 30 cabin storage compartments and Hyundai Bluelink connectivity",
    ],
    sourceNote: "Hyundai Indonesia official lineup (hyundai.com/id/id, 2026 OTR Jakarta); 5-year service estimate illustrative.",
    cabin3D: {
      bodyStyle: "mpv-3row",
      rows: 3,
      seatsByConfig: { "all-up": 7, "row3-folded": 5, "row2-3-folded": 2 },
      bayMmByConfig: {
        "all-up": [1160, 820, 410],
        "row3-folded": [1160, 840, 1080],
        "row2-3-folded": [1160, 860, 1840],
      },
      defaultPaintHex: "#D8D6D1",
      paintOptions: [
        { name: "Magnetic Silver", hex: "#B9BDC2" },
        { name: "Creamy White", hex: "#EAE7E1" },
        { name: "Dragon Red Pearl", hex: "#7C1E24" },
        { name: "Midnight Black", hex: "#1C1E22" },
      ],
      flatFloor: false,
    },
  },
  {
    id: "veloz-hev",
    brand: "Toyota",
    name: "Toyota Veloz Hybrid",
    trim: "Q HEV (Midpoint)",
    segment: "7-Seat Hybrid LMPV Rival",
    powertrain: "HEV",
    featuredInShowcase: false,
    has3DSimulator: false,
    otrJakarta: 365_000_000,
    otrRangeLabel: "Rp303M - Rp385M OTR Jakarta",
    njkbEstimate: 282_000_000,
    seats: 7,
    efficiencyKmPerUnit: 22.0,
    efficiencyUnitLabel: "22.0 km/L Pertamax (HEV combined)",
    annualMaintenanceIdr: 3_400_000,
    fiveYearMaintenanceIdr: 17_000_000,
    dimensionsMm: {
      length: 4512,
      width: 1780,
      height: 1700,
      wheelbase: 2750,
      groundClearance: 205,
    },
    cargoLiters: {
      allUp: 210,
      row3Folded: 590,
      row23Folded: 1450,
      frunk: 0,
    },
    highlights: [
      "Series-parallel hybrid powertrain with 20-24 km/L urban efficiency",
      "Subject to full provincial PKB, BBNKB, and 66% regional opsen outside Jakarta",
    ],
    sourceNote: "Indonesia market HEV pricing and road-test fuel economy (2025-2026); subject to regional tax as fossil-fuel hybrid.",
  },
  {
    id: "zenix-hev",
    brand: "Toyota",
    name: "Toyota Innova Zenix Hybrid",
    trim: "G HEV",
    segment: "7-Seat Medium Hybrid MPV Rival",
    powertrain: "HEV",
    featuredInShowcase: false,
    has3DSimulator: false,
    otrJakarta: 477_000_000,
    otrRangeLabel: "Rp475M - Rp630M OTR Jakarta",
    njkbEstimate: 368_000_000,
    seats: 7,
    efficiencyKmPerUnit: 19.0,
    efficiencyUnitLabel: "19.0 km/L Pertamax (HEV combined)",
    annualMaintenanceIdr: 3_900_000,
    fiveYearMaintenanceIdr: 19_500_000,
    dimensionsMm: {
      length: 4755,
      width: 1850,
      height: 1790,
      wheelbase: 2850,
      groundClearance: 185,
    },
    cargoLiters: {
      allUp: 260,
      row3Folded: 760,
      row23Folded: 1800,
      frunk: 0,
    },
    highlights: [
      "2.0L TNGA Hybrid MPV benchmark with 18-23 km/L combined economy",
      "Subject to full provincial PKB, BBNKB, and 66% regional opsen outside Jakarta",
    ],
    sourceNote: "Indonesia market HEV pricing and official specifications (2025-2026).",
  },
];

export const CARGO_ITEMS: CargoItemSpec[] = [
  {
    id: "stroller",
    name: "Folded Baby Stroller",
    category: "Family",
    volumeLiters: 110,
    weightKg: 9.5,
    dimensionsMm: { width: 460, height: 340, depth: 760 },
    colorHex: "#002C5F",
    accentHex: "#00AAD2",
    shape: "stroller",
    description: "Standard compact-fold Indonesian family stroller (760 x 460 x 340 mm).",
  },
  {
    id: "water-gallon",
    name: "2x 19L Water Gallons",
    category: "Daily",
    volumeLiters: 76,
    weightKg: 39,
    dimensionsMm: { width: 560, height: 490, depth: 280 },
    colorHex: "#00AAD2",
    accentHex: "#E0F5FA",
    shape: "gallon",
    description: "Two standard 19-liter dispenser water jugs standing upright.",
  },
  {
    id: "suitcase-m",
    name: "24-Inch Medium Suitcase",
    category: "Travel",
    volumeLiters: 78,
    weightKg: 15,
    dimensionsMm: { width: 440, height: 640, depth: 270 },
    colorHex: "#3A3F47",
    accentHex: "#B7B7B7",
    shape: "suitcase-m",
    description: "Hard-shell weekend luggage for out-of-town family trips.",
  },
  {
    id: "suitcase-l",
    name: "28-Inch Mudik Suitcase",
    category: "Travel",
    volumeLiters: 122,
    weightKg: 23,
    dimensionsMm: { width: 520, height: 740, depth: 310 },
    colorHex: "#6E5D4F",
    accentHex: "#D8D8D8",
    shape: "suitcase-l",
    description: "Large checked suitcase typical for intercity holiday travel.",
  },
  {
    id: "groceries",
    name: "Weekly Grocery Crates (2x)",
    category: "Daily",
    volumeLiters: 64,
    weightKg: 18,
    dimensionsMm: { width: 520, height: 320, depth: 380 },
    colorHex: "#445448",
    accentHex: "#D8D8D8",
    shape: "groceries",
    description: "Two rigid supermarket folding crates for household shopping.",
  },
  {
    id: "cooler",
    name: "Family Cooler / Folding Gear",
    category: "Family",
    volumeLiters: 130,
    weightKg: 14,
    dimensionsMm: { width: 680, height: 420, depth: 440 },
    colorHex: "#8C4A32",
    accentHex: "#F6F3F2",
    shape: "cooler",
    description: "Large 55L cooler box or foldable wheelchair/camping kit.",
  },
];

export const SIMULATOR_VEHICLES = VEHICLES.filter((v) => v.has3DSimulator);
export const SHOWCASE_VEHICLES = VEHICLES.filter((v) => v.featuredInShowcase);

export function getVehicleById(id: string): VehicleSpec {
  const found = VEHICLES.find((v) => v.id === id);
  if (!found) {
    return VEHICLES[0];
  }
  return found;
}
