export type ClaimStatus = "approved" | "in-review" | "dealer-rejected" | "hq-appealed";

export interface WarrantyClaimRecord {
  claimId: string;
  vehicleModel: string;
  modelYear: number;
  dealerOrigin: string;
  componentCategory: string;
  submittedDate: string;
  slaDeadlineLabel: string;
  slaHoursRemaining: number;
  status: ClaimStatus;
  standardRuleCode: string;
  decisionSummary: string;
  dealerNote: string;
  canAppealToHq: boolean;
}

export interface PriorityPartSku {
  sku: string;
  name: string;
  category:
    | "EV High-Voltage & Pendingin"
    | "Pengereman & Keselamatan"
    | "Suspensi & Kemudi"
    | "Bodi & Pencahayaan"
    | "Servis Berkala";
  compatibleModels: string[];
  cikarangStockStatus: "Tersedia - Jaminan 24 Jam" | "Stok Hub Dealer" | "Inden 3-5 Hari";
  dispatchWindow: string;
  indicativePriceIdr: number;
  priority500List: boolean;
}

export interface NeiraOrderRecord {
  orderId: string;
  variant: string;
  exteriorColor: string;
  deliveryCity: string;
  estimatedHandover: string;
  wallChargerStatus: string;
  plnUpgradeStatus: string;
  steps: {
    id: string;
    label: string;
    detail: string;
    dateLabel: string;
    state: "completed" | "current" | "upcoming";
  }[];
}

export const SAMPLE_WARRANTY_CLAIMS: WarrantyClaimRecord[] = [
  {
    claimId: "HMID-WC-2026-8841",
    vehicleModel: "Hyundai IONIQ 5 Signature",
    modelYear: 2023,
    dealerOrigin: "Hyundai Tangerang Selatan",
    componentCategory: "Modul Pengisian ICCU / On-Board Charger",
    submittedDate: "23 Des 2026",
    slaDeadlineLabel: "Dijawab dalam 1,5 hari kerja (Sesuai SLA 3 hari)",
    slaHoursRemaining: 0,
    status: "approved",
    standardRuleCode: "HMID-EV-STD-04",
    decisionSummary:
      "Disetujui berdasarkan standar garansi powertrain EV nasional (8 tahun / 160.000 km). Unit pengganti dikirim dari Parts Center Cikarang.",
    dealerNote: "Kode DTC diagnostik tercatat lewat GDS Smart dan langsung cocok dengan aturan nasional.",
    canAppealToHq: false,
  },
  {
    claimId: "HMID-WC-2026-8904",
    vehicleModel: "Hyundai STARGAZER Cartenz Prime",
    modelYear: 2025,
    dealerOrigin: "Hyundai Bandung Soekarno-Hatta",
    componentCategory: "Front Strut Mount & Bushing Steering Rack",
    submittedDate: "26 Des 2026",
    slaDeadlineLabel: "Tersisa 18 jam kerja (SLA 3 hari kerja)",
    slaHoursRemaining: 18,
    status: "in-review",
    standardRuleCode: "HMID-CH-STD-12",
    decisionSummary:
      "Tim teknis terpusat HMID sedang meninjau video inspeksi dealer untuk memastikan keputusan seragam antara dealer Jawa Barat dan Jabodetabek.",
    dealerNote: "Menunggu verifikasi silang terhadap matriks toleransi keausan nasional.",
    canAppealToHq: false,
  },
  {
    claimId: "HMID-WC-2026-8792",
    vehicleModel: "Hyundai CRETA Prime",
    modelYear: 2023,
    dealerOrigin: "Hyundai Surabaya HR Muhammad",
    componentCategory: "Solenoid Assembly Transmisi iVT",
    submittedDate: "24 Des 2026",
    slaDeadlineLabel: "Penolakan dealer terbit dalam 2 hari (Dapat Banding ke HQ)",
    slaHoursRemaining: 0,
    status: "dealer-rejected",
    standardRuleCode: "HMID-PT-EX-07",
    decisionSummary:
      "Dealer menolak klaim awal karena keterlambatan 1.100 km pada inspeksi oli 30.000 km. Aturan nasional memberi batas toleransi 1.500 km apabila riwayat servis resmi lainnya lengkap.",
    dealerNote:
      "Alasan penolakan tertulis tercatat otomatis. Pemilik dapat mengajukan banding satu klik ke HMID HQ untuk keputusan mengikat dalam 3 hari kerja.",
    canAppealToHq: true,
  },
];

export const PRIORITY_PARTS_CATALOG: PriorityPartSku[] = [
  {
    sku: "37513-NE100",
    name: "Blok Sel Baterai Modular Tunggal (NEIRA 51,4 kWh)",
    category: "EV High-Voltage & Pendingin",
    compatibleModels: ["Hyundai NEIRA"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Pengiriman hari yang sama dari Cikarang (<= 24 jam hub Jawa)",
    indicativePriceIdr: 24_500_000,
    priority500List: true,
  },
  {
    sku: "36401-GI050",
    name: "Integrated Charging Control Unit (ICCU)",
    category: "EV High-Voltage & Pendingin",
    compatibleModels: ["Hyundai IONIQ 5", "Hyundai KONA Electric"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Kurir prioritas udara/darat 24 jam dari Cikarang",
    indicativePriceIdr: 19_800_000,
    priority500List: true,
  },
  {
    sku: "25100-NE210",
    name: "Pompa Cairan Pendingin Termal Baterai EV",
    category: "EV High-Voltage & Pendingin",
    compatibleModels: ["Hyundai NEIRA", "Hyundai KONA Electric"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Jaminan 24 jam Parts Center Cikarang",
    indicativePriceIdr: 3_450_000,
    priority500List: true,
  },
  {
    sku: "91680-GI300",
    name: "Aktuator Port Pengisian Tegangan Tinggi",
    category: "EV High-Voltage & Pendingin",
    compatibleModels: ["Hyundai IONIQ 5", "Hyundai NEIRA"],
    cikarangStockStatus: "Stok Hub Dealer",
    dispatchWindow: "Transfer hub regional dalam 24 jam",
    indicativePriceIdr: 2_890_000,
    priority500List: true,
  },
  {
    sku: "58101-NE000",
    name: "Kampas Rem Depan Keramik (Khusus Regen EV)",
    category: "Pengereman & Keselamatan",
    compatibleModels: ["Hyundai NEIRA", "Hyundai KONA Electric"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Jaminan 24 jam Parts Center Cikarang",
    indicativePriceIdr: 1_240_000,
    priority500List: true,
  },
  {
    sku: "58101-BV100",
    name: "Kit Kampas Rem Depan (MPV / Compact SUV)",
    category: "Pengereman & Keselamatan",
    compatibleModels: ["Hyundai STARGAZER Cartenz", "Hyundai CRETA"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Tersedia di 95% jaringan dealer resmi",
    indicativePriceIdr: 890_000,
    priority500List: true,
  },
  {
    sku: "58920-NE400",
    name: "Sensor Kecepatan Roda ABS / ESC (Depan)",
    category: "Pengereman & Keselamatan",
    compatibleModels: ["Hyundai NEIRA", "Hyundai STARGAZER Cartenz"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Jaminan 24 jam Parts Center Cikarang",
    indicativePriceIdr: 760_000,
    priority500List: true,
  },
  {
    sku: "54651-NE010",
    name: "Shock Absorber MacPherson Strut Depan",
    category: "Suspensi & Kemudi",
    compatibleModels: ["Hyundai NEIRA"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Jaminan 24 jam Parts Center Cikarang",
    indicativePriceIdr: 1_950_000,
    priority500List: true,
  },
  {
    sku: "56500-BV210",
    name: "Tie-Rod End Rack Kemudi Elektrik MDPS",
    category: "Suspensi & Kemudi",
    compatibleModels: ["Hyundai STARGAZER Cartenz", "Hyundai CRETA"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Jaminan 24 jam Parts Center Cikarang",
    indicativePriceIdr: 685_000,
    priority500List: true,
  },
  {
    sku: "54500-GI100",
    name: "Lower Control Arm Depan",
    category: "Suspensi & Kemudi",
    compatibleModels: ["Hyundai IONIQ 5"],
    cikarangStockStatus: "Stok Hub Dealer",
    dispatchWindow: "24 jam Jabodetabek / 48 jam luar Jawa",
    indicativePriceIdr: 2_620_000,
    priority500List: true,
  },
  {
    sku: "92101-NE300",
    name: "Lampu Utama LED Horizon (Kiri)",
    category: "Bodi & Pencahayaan",
    compatibleModels: ["Hyundai NEIRA"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Jaminan 24 jam Parts Center Cikarang",
    indicativePriceIdr: 6_450_000,
    priority500List: true,
  },
  {
    sku: "87610-BV400",
    name: "Spion Lipat Elektrik dengan Kamera BVM",
    category: "Bodi & Pencahayaan",
    compatibleModels: ["Hyundai NEIRA", "Hyundai STARGAZER Cartenz"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Jaminan 24 jam Parts Center Cikarang",
    indicativePriceIdr: 3_180_000,
    priority500List: true,
  },
  {
    sku: "86511-GI200",
    name: "Bumper Depan (Primer Belum Dicat)",
    category: "Bodi & Pencahayaan",
    compatibleModels: ["Hyundai IONIQ 5"],
    cikarangStockStatus: "Inden 3-5 Hari",
    dispatchWindow: "3-5 hari kerja (pemenuhan bengkel body & paint)",
    indicativePriceIdr: 5_400_000,
    priority500List: false,
  },
  {
    sku: "97133-NE000",
    name: "Filter Udara Kabin Karbon Aktif PM2.5",
    category: "Servis Berkala",
    compatibleModels: ["Hyundai NEIRA", "Hyundai KONA Electric", "Hyundai IONIQ 5"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Tersedia di dealer dan gudang Cikarang",
    indicativePriceIdr: 315_000,
    priority500List: true,
  },
  {
    sku: "26300-35505",
    name: "Filter Oli Mesin Asli (Smartstream 1.5L)",
    category: "Servis Berkala",
    compatibleModels: ["Hyundai STARGAZER Cartenz", "Hyundai CRETA"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Tersedia di seluruh dealer resmi",
    indicativePriceIdr: 95_000,
    priority500List: true,
  },
  {
    sku: "37110-EV12V",
    name: "Aki Bantu AGM 12V (Sistem EV)",
    category: "Servis Berkala",
    compatibleModels: ["Hyundai NEIRA", "Hyundai IONIQ 5", "Hyundai KONA Electric"],
    cikarangStockStatus: "Tersedia - Jaminan 24 Jam",
    dispatchWindow: "Jaminan 24 jam Parts Center Cikarang",
    indicativePriceIdr: 2_150_000,
    priority500List: true,
  },
];

export const SAMPLE_NEIRA_ORDERS: NeiraOrderRecord[] = [
  {
    orderId: "ORD-NR-2026-1048",
    variant: "Hyundai NEIRA Prime 51,4 kWh (7-Seater)",
    exteriorColor: "Hyundai Deep Blue",
    deliveryCity: "Jakarta Selatan",
    estimatedHandover: "14 Januari 2027",
    wallChargerStatus: "Wallbox AC 7,4 kW Terjadwal (9 Jan 2027)",
    plnUpgradeStatus: "Tambah Daya PLN R-2 5.500 VA -> 7.700 VA Disetujui",
    steps: [
      {
        id: "st-1",
        label: "Pre-Booking Terkonfirmasi",
        detail: "Alokasi terkunci di Batch 1 (kuota 1.000 unit perdana) dengan rincian OTR transparan.",
        dateLabel: "12 Des 2026",
        state: "completed",
      },
      {
        id: "st-2",
        label: "Perakitan & QA HMMI Cikarang",
        detail: "Pemasangan bodi, paket baterai modular 51,4 kWh, dan uji telemetri awal Bluelink selesai.",
        dateLabel: "22 Des 2026",
        state: "completed",
      },
      {
        id: "st-3",
        label: "Kesiapan Wall-Charger & Daya PLN",
        detail: "Mitra kelistrikan tersertifikasi selesai survei lokasi; pemasangan dijadwalkan sebelum serah terima.",
        dateLabel: "09 Jan 2027",
        state: "current",
      },
      {
        id: "st-4",
        label: "Inspeksi Pra-Kirim & Serah Terima",
        detail: "Pendaftaran STNK 0% PKB/BBNKB rampung dan Bluelink Battery Passport diaktifkan.",
        dateLabel: "14 Jan 2027",
        state: "upcoming",
      },
    ],
  },
  {
    orderId: "ORD-NR-2026-1192",
    variant: "Hyundai NEIRA Style 51,4 kWh (Fleet 12 Unit)",
    exteriorColor: "Creamy White Pearl",
    deliveryCity: "Semarang (Jawa Tengah)",
    estimatedHandover: "28 Januari 2027",
    wallChargerStatus: "Survei 2x AC Charger Depot 22 kW Selesai",
    plnUpgradeStatus: "Tinjauan Panel Komersial PLN B-2",
    steps: [
      {
        id: "st-f1",
        label: "PO Armada & Persetujuan HCFI Korporasi",
        detail: "Alokasi 12 unit shuttle disetujui beserta kontrak servis TCO terintegrasi.",
        dateLabel: "18 Des 2026",
        state: "completed",
      },
      {
        id: "st-f2",
        label: "Slot Produksi HMMI Cikarang",
        detail: "Perakitan batch berjalan di pabrik Deltamas (Unit 1-12).",
        dateLabel: "06 Jan 2027",
        state: "current",
      },
      {
        id: "st-f3",
        label: "Komisioning Pengisi Daya Depot",
        detail: "Pemasangan charger AC berimbang beban serta aktivasi dasbor Bluelink Fleet.",
        dateLabel: "19 Jan 2027",
        state: "upcoming",
      },
      {
        id: "st-f4",
        label: "Samsat Jawa Tengah & Pengiriman Armada",
        detail: "Penerbitan pelat nomor EV 0% PKB/BBNKB dan orientasi pengemudi selesai.",
        dateLabel: "28 Jan 2027",
        state: "upcoming",
      },
    ],
  },
];
