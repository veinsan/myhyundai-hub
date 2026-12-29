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
    label: "Ayah (Pengemudi)",
    roleLabel: "Baris 1 Kanan (Setir Kanan)",
    seatSlot: "row1-driver",
    row: 1,
    heightCm: 174,
    weightKg: 74,
    bodyType: "adult-male",
    skinHex: "#D4A383",
    shirtHex: "#1D3557",
    pantsHex: "#2F343D",
    hairHex: "#1A1918",
    note: "Pengemudi pada posisi setir kanan Indonesia dengan tangan di lingkar kemudi.",
  },
  {
    id: "istri",
    label: "Istri (Penumpang Depan)",
    roleLabel: "Baris 1 Kiri",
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
    note: "Penumpang depan dengan ruang kaki lega ke dasbor.",
  },
  {
    id: "anak-sd",
    label: "Anak SD (8 thn)",
    roleLabel: "Baris 2 Kiri",
    seatSlot: "row2-left",
    row: 2,
    heightCm: 128,
    weightKg: 28,
    bodyType: "child",
    skinHex: "#D8A98A",
    shirtHex: "#2E6F95",
    pantsHex: "#2A3240",
    hairHex: "#1B1A19",
    note: "Anak usia sekolah dasar di belakang kursi penumpang depan.",
  },
  {
    id: "balita-isofix",
    label: "Balita + Kursi ISOFIX",
    roleLabel: "Baris 2 Kanan (ISOFIX)",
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
    note: "Balita usia 2 tahun terpasang aman di kursi anak ISOFIX 3D.",
  },
  {
    id: "remaja-tengah",
    label: "Kakak / Remaja (15 thn)",
    roleLabel: "Baris 2 Tengah",
    seatSlot: "row2-center",
    row: 2,
    heightCm: 166,
    weightKg: 54,
    bodyType: "teen",
    skinHex: "#CFA080",
    shirtHex: "#4A5D52",
    pantsHex: "#262A32",
    hairHex: "#181818",
    note: "Menguji ruang kaki tengah: lantai rata penuh pada EV dibanding tunnel pada ICE.",
  },
  {
    id: "nenek-row3",
    label: "Ibu / Nenek",
    roleLabel: "Baris 3 Kiri",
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
    note: "Penumpang Baris 3 (tersedia pada NEIRA dan STARGAZER 7-seater saat Baris 3 tegak).",
  },
  {
    id: "adik-row3",
    label: "Adik / Kerabat",
    roleLabel: "Baris 3 Kanan",
    seatSlot: "row3-right",
    row: 3,
    heightCm: 164,
    weightKg: 60,
    bodyType: "adult-male",
    skinHex: "#D1A284",
    shirtHex: "#5B6470",
    pantsHex: "#2A2D34",
    hairHex: "#1C1B1A",
    note: "Penumpang kedua di Baris 3 untuk perjalanan keluarga penuh 7 penumpang.",
  },
];

export const FAMILY_SCENARIO_PRESETS: FamilyScenarioPreset[] = [
  {
    id: "young-family",
    label: "Keluarga Muda + Balita (3P)",
    subtitle: "Ayah, Istri, Balita ISOFIX + Baris 3 dilipat untuk stroller dan belanja mingguan",
    seatConfig: "row3-folded",
    occupantIds: ["ayah", "istri", "balita-isofix"],
    cargoIds: ["stroller", "water-gallon", "groceries"],
  },
  {
    id: "weekend-bandung",
    label: "Akhir Pekan ke Bandung (5P)",
    subtitle: "Ayah, Istri, 2 Anak + Balita ISOFIX + Baris 3 dilipat membawa koper dan cooler box",
    seatConfig: "row3-folded",
    occupantIds: ["ayah", "istri", "anak-sd", "balita-isofix", "remaja-tengah"],
    cargoIds: ["stroller", "suitcase-m", "suitcase-m", "cooler"],
  },
  {
    id: "mudik-7p",
    label: "Mudik Keluarga Besar (7P)",
    subtitle: "Seluruh 7 kursi terisi termasuk Baris 3 + uji kapasitas bagasi belakang",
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
    subtitle: "Hanya Ayah dan Istri; Baris 2 dan 3 dilipat rata untuk kapasitas kargo maksimal",
    seatConfig: "row2-3-folded",
    occupantIds: ["ayah", "istri"],
    cargoIds: ["stroller", "suitcase-l", "suitcase-l", "suitcase-m", "cooler", "water-gallon"],
  },
];
