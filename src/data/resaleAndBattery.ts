export interface TradeInModelEntry {
  id: string;
  brand: string;
  model: string;
  segment: string;
  /** Illustrative 2025 base used-market reference price (IDR) before age/mileage adjustments */
  referenceBaseIdr: number;
  annualRetentionFactor: number;
}

export interface BatteryModuleTelemetry {
  moduleNumber: number;
  sohPercent: number;
  voltageV: number;
  tempC: number;
  status: "healthy" | "monitor" | "replace";
  replacementCostIdr: number;
}

export interface ServiceLogEntry {
  id: string;
  date: string;
  odometerKm: number;
  dealerName: string;
  serviceType: string;
  verifiedByBluelink: boolean;
}

export interface BatteryPassportRecord {
  id: string;
  passportCode: string;
  vehicleLabel: string;
  modelYear: number;
  batteryArchitecture: string;
  moduleCount: 24 | 32;
  packCapacityKwh: number;
  overallSohPercent: number;
  verifiedOdometerKm: number;
  lastTelemetrySync: string;
  rvgEligibility: "Memenuhi Syarat (Tier A)" | "Memenuhi Syarat Setelah Servis 1 Modul";
  rvgSummaryNote: string;
  modules: BatteryModuleTelemetry[];
  serviceLogs: ServiceLogEntry[];
}

export const TRADE_IN_CATALOG: TradeInModelEntry[] = [
  { id: "toyota-avanza", brand: "Toyota", model: "Avanza 1.5 G CVT", segment: "LMPV", referenceBaseIdr: 232_000_000, annualRetentionFactor: 0.90 },
  { id: "toyota-veloz", brand: "Toyota", model: "Veloz 1.5 Q CVT", segment: "LMPV", referenceBaseIdr: 268_000_000, annualRetentionFactor: 0.90 },
  { id: "toyota-innova-reborn", brand: "Toyota", model: "Innova Reborn 2.4 Diesel G", segment: "Medium MPV", referenceBaseIdr: 375_000_000, annualRetentionFactor: 0.92 },
  { id: "honda-brv", brand: "Honda", model: "BR-V Prestige CVT", segment: "LSUV", referenceBaseIdr: 264_000_000, annualRetentionFactor: 0.89 },
  { id: "honda-hrv", brand: "Honda", model: "HR-V SE CVT", segment: "Compact SUV", referenceBaseIdr: 336_000_000, annualRetentionFactor: 0.90 },
  { id: "mitsubishi-xpander", brand: "Mitsubishi", model: "Xpander Ultimate CVT", segment: "LMPV", referenceBaseIdr: 262_000_000, annualRetentionFactor: 0.89 },
  { id: "suzuki-xl7", brand: "Suzuki", model: "XL7 Hybrid Alpha AT", segment: "LSUV", referenceBaseIdr: 248_000_000, annualRetentionFactor: 0.88 },
  { id: "hyundai-stargazer", brand: "Hyundai", model: "Stargazer Prime IVT", segment: "LMPV", referenceBaseIdr: 252_000_000, annualRetentionFactor: 0.87 },
  { id: "hyundai-creta", brand: "Hyundai", model: "Creta Prime IVT", segment: "Compact SUV", referenceBaseIdr: 318_000_000, annualRetentionFactor: 0.88 },
  { id: "hyundai-ioniq5", brand: "Hyundai", model: "IONIQ 5 Signature Long Range", segment: "EV Crossover", referenceBaseIdr: 560_000_000, annualRetentionFactor: 0.83 },
];

function buildModules(
  count: 24 | 32,
  baseSoh: number,
  anomalies: Record<number, { soh: number; temp: number; cost: number }>
): BatteryModuleTelemetry[] {
  return Array.from({ length: count }, (_, idx) => {
    const num = idx + 1;
    const anomaly = anomalies[num];
    const variance = ((num * 7) % 11) * 0.14 - 0.7;
    const soh = Number((anomaly ? anomaly.soh : Math.min(99.2, baseSoh + variance)).toFixed(1));
    const status: BatteryModuleTelemetry["status"] =
      soh >= 90 ? "healthy" : soh >= 80 ? "monitor" : "replace";
    return {
      moduleNumber: num,
      sohPercent: soh,
      voltageV: Number((3.82 + (soh - 85) * 0.008).toFixed(2)),
      tempC: anomaly ? anomaly.temp : 30 + (num % 4),
      status,
      replacementCostIdr: anomaly ? anomaly.cost : 24_000_000,
    };
  });
}

export const BATTERY_PASSPORTS: BatteryPassportRecord[] = [
  {
    id: "neira-demo-passport",
    passportCode: "HMID-BL-NR26-0412",
    vehicleLabel: "Hyundai NEIRA Prime (51,4 kWh)",
    modelYear: 2026,
    batteryArchitecture: "Paket Baterai Nikel Modular 32 Modul (HMMI / HLI)",
    moduleCount: 32,
    packCapacityKwh: 51.4,
    overallSohPercent: 96.4,
    verifiedOdometerKm: 18_420,
    lastTelemetrySync: "27 Des 2026 09.15 WIB (Simulasi Snapshot Bluelink)",
    rvgEligibility: "Memenuhi Syarat (Tier A)",
    rvgSummaryNote:
      "Memenuhi syarat penjualan kembali tersertifikasi Hyundai Promise dan Capped Resale Value Guarantee (RVG) berkat kepatuhan servis resmi 100%.",
    modules: buildModules(32, 96.4, {
      14: { soh: 93.8, temp: 33, cost: 22_000_000 },
      27: { soh: 94.1, temp: 32, cost: 22_000_000 },
    }),
    serviceLogs: [
      {
        id: "srv-nr-1",
        date: "14 Mei 2026",
        odometerKm: 5_110,
        dealerName: "Hyundai Simprug Jakarta (Resmi HMID)",
        serviceType: "Inspeksi EV Pertama + Kalibrasi Firmware BMS",
        verifiedByBluelink: true,
      },
      {
        id: "srv-nr-2",
        date: "19 Nov 2026",
        odometerKm: 16_890,
        dealerName: "Hyundai Kebon Jeruk Jakarta (Resmi HMID)",
        serviceType: "Servis Berkala 15.000 km + Cek Minyak Rem & Pendingin",
        verifiedByBluelink: true,
      },
    ],
  },
  {
    id: "ioniq5-demo-passport",
    passportCode: "HMID-BL-IQ23-2189",
    vehicleLabel: "Hyundai IONIQ 5 Signature Long Range (72,6 kWh)",
    modelYear: 2023,
    batteryArchitecture: "Paket Tegangan Tinggi E-GMP 24 Modul",
    moduleCount: 24,
    packCapacityKwh: 72.6,
    overallSohPercent: 91.2,
    verifiedOdometerKm: 54_800,
    lastTelemetrySync: "26 Des 2026 17.40 WIB (Simulasi Snapshot Bluelink)",
    rvgEligibility: "Memenuhi Syarat Setelah Servis 1 Modul",
    rvgSummaryNote:
      "Modul #17 menunjukkan penurunan lebih cepat (78,4% SoH). Mengganti Modul #17 saja diperkirakan memakan biaya Rp28 jt alih-alih Rp350 jt untuk paket penuh, lalu memulihkan kesehatan baterai ke 92,8%.",
    modules: buildModules(24, 92.4, {
      9: { soh: 86.2, temp: 34, cost: 26_000_000 },
      17: { soh: 78.4, temp: 37, cost: 28_000_000 },
    }),
    serviceLogs: [
      {
        id: "srv-iq-1",
        date: "08 Mar 2024",
        odometerKm: 15_200,
        dealerName: "Hyundai BSD City (Resmi HMID)",
        serviceType: "Servis EV 15.000 km + Inspeksi Recall ICCU",
        verifiedByBluelink: true,
      },
      {
        id: "srv-iq-2",
        date: "17 Feb 2025",
        odometerKm: 31_450,
        dealerName: "Hyundai BSD City (Resmi HMID)",
        serviceType: "Servis EV 30.000 km + Penggantian Cairan Pendingin",
        verifiedByBluelink: true,
      },
      {
        id: "srv-iq-3",
        date: "22 Jun 2026",
        odometerKm: 48_900,
        dealerName: "Hyundai Pondok Indah (Resmi HMID)",
        serviceType: "Inspeksi 45.000 km + Audit Keseimbangan Sel Bluelink",
        verifiedByBluelink: true,
      },
    ],
  },
];

export const BATTERY_COST_COMPARISON = {
  modularMinIdr: 15_000_000,
  modularMaxIdr: 40_000_000,
  fullPackMinIdr: 300_000_000,
  fullPackMaxIdr: 400_000_000,
  historicalIoniq5DropLabel:
    "penurunan harga bekas sebesar 40%-57% pada unit awal IONIQ 5 yang tidak disertai bukti kesehatan baterai",
} as const;

export const CAPPED_RVG_GOVERNANCE_RULES = [
  {
    criterion: "Kepatuhan Servis Berkala",
    requirement:
      "100% perawatan berkala dilakukan di dealer resmi HMID dan tersinkronisasi dengan Bluelink.",
  },
  {
    criterion: "Batas Kesehatan Baterai",
    requirement:
      "Skor SoH total terverifikasi Bluelink minimal 85% saat inspeksi Trade-In (atau perbaikan satu modul sebelum penjualan kembali).",
  },
  {
    criterion: "Cadangan Risiko Terukur (Capped Liability)",
    requirement:
      "HMID membatasi eksposur buyback per angkatan kendaraan melalui cadangan aktuaria dan rekondisi Hyundai Promise.",
  },
  {
    criterion: "Keaslian Odometer & Bebas Insiden Berat",
    requirement:
      "Telemetri odometer Bluelink terverifikasi bebas manipulasi serta tanpa riwayat kerusakan rangka atau terendam banjir.",
  },
] as const;
