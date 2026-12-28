import type { SeatConfiguration } from "./vehicles";

export type SeatSlotId =
  | "row1-driver"
  | "row1-front"
  | "row2-left"
  | "row2-center"
  | "row2-right"
  | "row3-left"
  | "row3-right";

export type OccupantBodyType = "adult-male" | "adult-female" | "teen" | "child" | "toddler-isofix";

export interface FamilyOccupantSpec {
  id: string;
  label: string;
  roleLabel: string;
  seatSlot: SeatSlotId;
  row: 1 | 2 | 3;
  heightCm: number;
  weightKg: number;
  bodyType: OccupantBodyType;
  skinHex: string;
  shirtHex: string;
  pantsHex: string;
  hairHex: string;
  hasHijab?: boolean;
  hasIsofixSeat?: boolean;
  note: string;
}

export interface FamilyScenarioPreset {
  id: string;
  label: string;
  subtitle: string;
  seatConfig: SeatConfiguration;
  occupantIds: string[];
  cargoIds: string[];
}

export const FAMILY_OCCUPANTS: FamilyOccupantSpec[] = [
  {
    id: "ayah",
    label: "Ayah (Driver)",
    roleLabel: "Row 1 Right (RHD)",
    seatSlot: "row1-driver",
    row: 1,
    heightCm: 174,
    weightKg: 74,
    bodyType: "adult-male",
    skinHex: "#D4A383",
    shirtHex: "#1D3557",
    pantsHex: "#2F343D",
    hairHex: "#1A1918",
    note: "Driver seated in Indonesian right-hand-drive position with hands on wheel.",
  },
  {
    id: "istri",
    label: "Istri (Spouse)",
    roleLabel: "Row 1 Left",
    seatSlot: "row1-front",
    row: 1,
    heightCm: 162,
    weightKg: 56,
    bodyType: "adult-female",
    skinHex: "#DCAD8E",
    shirtHex: "#D8CFC4",
    pantsHex: "#3C4048",
    hairHex: "#2A2421",
    hasHijab: true,
    note: "Front passenger seated comfortably with dashboard leg clearance.",
  },
  {
    id: "anak-sd",
    label: "Anak SD (8 yrs)",
    roleLabel: "Row 2 Left",
    seatSlot: "row2-left",
    row: 2,
    heightCm: 128,
    weightKg: 28,
    bodyType: "child",
    skinHex: "#D8A98A",
    shirtHex: "#2E6F95",
    pantsHex: "#2A3240",
    hairHex: "#1B1A19",
    note: "Elementary school child seated behind front passenger.",
  },
  {
    id: "balita-isofix",
    label: "Balita + ISOFIX Seat",
    roleLabel: "Row 2 Right (ISOFIX)",
    seatSlot: "row2-right",
    row: 2,
    heightCm: 88,
    weightKg: 22, // 13 kg toddler + 9 kg ISOFIX safety seat
    bodyType: "toddler-isofix",
    skinHex: "#E0B497",
    shirtHex: "#C97B63",
    pantsHex: "#364559",
    hairHex: "#221E1C",
    hasIsofixSeat: true,
    note: "2-year-old toddler secured in 3D ISOFIX child car seat with side-impact wings.",
  },
  {
    id: "remaja-tengah",
    label: "Kakak / Remaja (15 yrs)",
    roleLabel: "Row 2 Center",
    seatSlot: "row2-center",
    row: 2,
    heightCm: 166,
    weightKg: 54,
    bodyType: "teen",
    skinHex: "#CFA080",
    shirtHex: "#4A5D52",
    pantsHex: "#262A32",
    hairHex: "#181818",
    note: "Tests center-floor footroom: completely flat on EV vs raised tunnel on ICE.",
  },
  {
    id: "nenek-row3",
    label: "Ibu / Nenek",
    roleLabel: "Row 3 Left",
    seatSlot: "row3-left",
    row: 3,
    heightCm: 158,
    weightKg: 58,
    bodyType: "adult-female",
    skinHex: "#CCA082",
    shirtHex: "#7A5260",
    pantsHex: "#2C2E35",
    hairHex: "#3E3C3B",
    hasHijab: true,
    note: "Row 3 passenger (available on 7-seat NEIRA & STARGAZER when Row 3 is upright).",
  },
  {
    id: "adik-row3",
    label: "Adik / Kerabat",
    roleLabel: "Row 3 Right",
    seatSlot: "row3-right",
    row: 3,
    heightCm: 164,
    weightKg: 60,
    bodyType: "adult-male",
    skinHex: "#D1A284",
    shirtHex: "#5B6470",
    pantsHex: "#2A2D34",
    hairHex: "#1C1B1A",
    note: "Second Row 3 adult/teen passenger for full 7-seat Indonesian family trips.",
  },
];

export const FAMILY_SCENARIO_PRESETS: FamilyScenarioPreset[] = [
  {
    id: "young-family",
    label: "Keluarga Muda + Balita (3P)",
    subtitle: "Ayah, Istri, Balita ISOFIX + Row 3 folded for stroller & weekly groceries",
    seatConfig: "row3-folded",
    occupantIds: ["ayah", "istri", "balita-isofix"],
    cargoIds: ["stroller", "water-gallon", "groceries"],
  },
  {
    id: "weekend-bandung",
    label: "Weekend Bandung (5P)",
    subtitle: "Ayah, Istri, 2 Anak + Balita ISOFIX + Row 3 folded with suitcases & cooler",
    seatConfig: "row3-folded",
    occupantIds: ["ayah", "istri", "anak-sd", "balita-isofix", "remaja-tengah"],
    cargoIds: ["stroller", "suitcase-m", "suitcase-m", "cooler"],
  },
  {
    id: "mudik-7p",
    label: "Mudik Keluarga Besar (7P)",
    subtitle: "All 7 seats occupied including Row 3 grandparents + compact rear bay check",
    seatConfig: "all-up",
    occupantIds: [
      "ayah",
      "istri",
      "anak-sd",
      "balita-isofix",
      "remaja-tengah",
      "nenek-row3",
      "adik-row3",
    ],
    cargoIds: ["suitcase-m", "water-gallon", "groceries"],
  },
  {
    id: "max-cargo",
    label: "Angkut Barang / Pindahan (2P)",
    subtitle: "Ayah & Istri only; Rows 2 & 3 folded completely flat for maximum cargo",
    seatConfig: "row2-3-folded",
    occupantIds: ["ayah", "istri"],
    cargoIds: ["stroller", "suitcase-l", "suitcase-l", "suitcase-m", "cooler", "water-gallon"],
  },
];
