export interface AuthorizedDealer {
  id: string;
  name: string;
  cityId: "jakarta" | "bandung" | "surabaya" | "semarang" | "yogyakarta" | "makassar";
  cityLabel: string;
  area: string;
  address: string;
  phone: string;
  phoneHref: string;
  hours: string;
  services: ("3S Showroom & Service" | "EV Fast Charger" | "Body & Paint" | "Hyundai Promise")[];
  availableModels: ("neira-ev" | "ioniq5" | "kona-ev" | "stargazer-cartenz" | "santa-fe" | "creta")[];
  testDriveUnits: string[];
  mapsUrl: string;
}

export interface WarrantyCoverageItem {
  id: string;
  title: string;
  term: string;
  scope: string;
  preSaleValue: string;
}

export interface ServiceScheduleRow {
  intervalKm: string;
  evTasks: string;
  evEstimateIdr: string;
  hybridTasks: string;
  hybridEstimateIdr: string;
  iceTasks: string;
  iceEstimateIdr: string;
}

export const HMID_OFFICIAL_CALL_CENTER = {
  number: "0 800 1 878 878",
  href: "tel:08001878878",
  hours: "24 Jam / 7 Hari (Bebas Pulsa Indonesia)",
} as const;

export const AUTHORIZED_DEALERS: AuthorizedDealer[] = [
  {
    id: "hyundai-simprug",
    name: "Hyundai Simprug",
    cityId: "jakarta",
    cityLabel: "Jakarta",
    area: "Jakarta Selatan",
    address: "Jl. Teuku Nyak Arief No. 14, Grogol Selatan, Kebayoran Lama, Jakarta Selatan 12220",
    phone: "(021) 7289-5555",
    phoneHref: "tel:+622172895555",
    hours: "Senin - Sabtu 08.30 - 17.00 WIB | Minggu 09.00 - 15.00 WIB",
    services: ["3S Showroom & Service", "EV Fast Charger", "Hyundai Promise"],
    availableModels: ["neira-ev", "ioniq5", "kona-ev", "stargazer-cartenz", "santa-fe", "creta"],
    testDriveUnits: ["Hyundai NEIRA Prime", "IONIQ 5 Signature", "SANTA FE Hybrid", "STARGAZER Cartenz"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+Simprug+Jakarta+Selatan",
  },
  {
    id: "hyundai-kebon-jeruk",
    name: "Hyundai Kebon Jeruk",
    cityId: "jakarta",
    cityLabel: "Jakarta",
    area: "Jakarta Barat",
    address: "Jl. Panjang No. 5, Kedoya Utara, Kebon Jeruk, Jakarta Barat 11520",
    phone: "0878-8407-1030",
    phoneHref: "tel:+6287884071030",
    hours: "Senin - Sabtu 08.30 - 17.00 WIB",
    services: ["3S Showroom & Service", "EV Fast Charger"],
    availableModels: ["neira-ev", "kona-ev", "stargazer-cartenz", "creta"],
    testDriveUnits: ["Hyundai NEIRA Style", "KONA Electric", "STARGAZER Cartenz"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+Kebon+Jeruk+Jakarta+Barat",
  },
  {
    id: "hyundai-bsd-city",
    name: "Hyundai BSD City",
    cityId: "jakarta",
    cityLabel: "Jakarta",
    area: "Tangerang / Jabodetabek",
    address: "Jl. BSD Boulevard Utara, De Park Lot II No. 18A, Pagedangan, Tangerang 15331",
    phone: "(021) 5319-8000",
    phoneHref: "tel:+622153198000",
    hours: "Senin - Sabtu 08.30 - 17.00 WIB | Minggu 09.00 - 16.00 WIB",
    services: ["3S Showroom & Service", "EV Fast Charger", "Body & Paint", "Hyundai Promise"],
    availableModels: ["neira-ev", "ioniq5", "kona-ev", "stargazer-cartenz", "santa-fe", "creta"],
    testDriveUnits: ["Hyundai NEIRA Prime", "IONIQ 5 Long Range", "SANTA FE Hybrid"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+BSD+City+Tangerang",
  },
  {
    id: "hyundai-cihampelas",
    name: "Hyundai Cihampelas",
    cityId: "bandung",
    cityLabel: "Bandung",
    area: "Bandung Pusat (Jawa Barat)",
    address: "Jl. Cihampelas No. 6, Bandung, Jawa Barat 40116",
    phone: "(022) 426-5555",
    phoneHref: "tel:+62224265555",
    hours: "Senin - Sabtu 08.30 - 17.00 WIB",
    services: ["3S Showroom & Service", "EV Fast Charger"],
    availableModels: ["neira-ev", "ioniq5", "kona-ev", "stargazer-cartenz", "creta"],
    testDriveUnits: ["Hyundai NEIRA Style", "IONIQ 5", "STARGAZER Cartenz"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+Cihampelas+Bandung",
  },
  {
    id: "hyundai-soekarno-hatta",
    name: "Hyundai Soekarno-Hatta Bandung",
    cityId: "bandung",
    cityLabel: "Bandung",
    area: "Bandung Timur (Jawa Barat)",
    address: "Jl. Soekarno Hatta No. 625, Bandung, Jawa Barat",
    phone: "(022) 7351-2999",
    phoneHref: "tel:+622273512999",
    hours: "Senin - Sabtu 08.30 - 17.00 WIB",
    services: ["3S Showroom & Service", "EV Fast Charger", "Body & Paint"],
    availableModels: ["neira-ev", "stargazer-cartenz", "santa-fe", "creta"],
    testDriveUnits: ["Hyundai NEIRA Prime", "SANTA FE Hybrid", "STARGAZER Cartenz"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+Soekarno+Hatta+Bandung",
  },
  {
    id: "hyundai-basuki-rahmat",
    name: "Hyundai Basuki Rahmat",
    cityId: "surabaya",
    cityLabel: "Surabaya",
    area: "Surabaya Pusat (Jawa Timur)",
    address: "Jl. Basuki Rahmat No. 14, Kedungdoro, Tegalsari, Surabaya 60261",
    phone: "0822-3167-7095",
    phoneHref: "tel:+6282231677095",
    hours: "Senin - Sabtu 08.30 - 17.00 WIB",
    services: ["3S Showroom & Service", "EV Fast Charger", "Hyundai Promise"],
    availableModels: ["neira-ev", "ioniq5", "kona-ev", "stargazer-cartenz", "santa-fe", "creta"],
    testDriveUnits: ["Hyundai NEIRA Prime", "IONIQ 5", "STARGAZER Cartenz"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+Basuki+Rahmat+Surabaya",
  },
  {
    id: "hyundai-hr-muhammad",
    name: "Hyundai HR Muhammad",
    cityId: "surabaya",
    cityLabel: "Surabaya",
    area: "Surabaya Barat (Jawa Timur)",
    address: "Jl. Mayjen HR. Muhammad No. 35C, Sonokwijenan, Sukomanunggal, Surabaya",
    phone: "0813-8600-5011",
    phoneHref: "tel:+6281386005011",
    hours: "Senin - Sabtu 08.30 - 17.00 WIB",
    services: ["3S Showroom & Service", "EV Fast Charger"],
    availableModels: ["neira-ev", "kona-ev", "stargazer-cartenz", "creta"],
    testDriveUnits: ["Hyundai NEIRA Style", "KONA Electric", "CRETA"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+HR+Muhammad+Surabaya",
  },
  {
    id: "hyundai-puri-anjasmoro",
    name: "Hyundai Puri Anjasmoro",
    cityId: "semarang",
    cityLabel: "Semarang",
    area: "Semarang Barat (Jawa Tengah)",
    address: "Jl. Madukoro No. 4-5 (Komplek PRPP), Tawangsari, Semarang Barat 50144",
    phone: "(024) 761-0088",
    phoneHref: "tel:+62247610088",
    hours: "Senin - Sabtu 08.30 - 17.00 WIB",
    services: ["3S Showroom & Service", "EV Fast Charger"],
    availableModels: ["neira-ev", "ioniq5", "kona-ev", "stargazer-cartenz", "santa-fe", "creta"],
    testDriveUnits: ["Hyundai NEIRA Prime", "STARGAZER Cartenz", "KONA Electric"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+Puri+Anjasmoro+Semarang",
  },
  {
    id: "hyundai-adisucipto",
    name: "Hyundai Adisucipto Yogyakarta",
    cityId: "yogyakarta",
    cityLabel: "Yogyakarta",
    area: "Sleman / DI Yogyakarta",
    address: "Jl. Laksda Adisucipto KM. 9, Maguwoharjo, Depok, Sleman, DIY 55281",
    phone: "0859-4620-2361",
    phoneHref: "tel:+6285946202361",
    hours: "Senin - Sabtu 08.30 - 17.00 WIB",
    services: ["3S Showroom & Service", "EV Fast Charger"],
    availableModels: ["neira-ev", "ioniq5", "stargazer-cartenz", "creta"],
    testDriveUnits: ["Hyundai NEIRA Style", "STARGAZER Cartenz", "CRETA"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+Adisucipto+Yogyakarta",
  },
  {
    id: "hyundai-pettarani",
    name: "Hyundai Pettarani Makassar",
    cityId: "makassar",
    cityLabel: "Makassar",
    area: "Rappocini (Sulawesi Selatan)",
    address: "Jl. A. P. Pettarani No. 55, Buakana, Rappocini, Kota Makassar 90222",
    phone: "0813-7776-9994",
    phoneHref: "tel:+6281377769994",
    hours: "Senin - Sabtu 08.30 - 17.00 WITA",
    services: ["3S Showroom & Service", "EV Fast Charger"],
    availableModels: ["neira-ev", "kona-ev", "stargazer-cartenz", "santa-fe", "creta"],
    testDriveUnits: ["Hyundai NEIRA Prime", "STARGAZER Cartenz", "SANTA FE Hybrid"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+Pettarani+Makassar",
  },
];

export const HYUNDAI_WARRANTY_COVERAGE: WarrantyCoverageItem[] = [
  {
    id: "ev-battery",
    title: "Garansi Baterai Tegangan Tinggi EV",
    term: "8 Tahun / 160.000 km",
    scope:
      "Menanggung penurunan kapasitas baterai di bawah 70% SoH serta cacat sel modular pada NEIRA, IONIQ 5, dan KONA Electric.",
    preSaleValue:
      "Mengurangi kekhawatiran ganti satu paket baterai; penggantian per modul pascagaransi berkisar Rp15 jt-Rp40 jt dibanding Rp300 jt-Rp400 jt paket penuh.",
  },
  {
    id: "basic-vehicle",
    title: "Garansi Dasar Kendaraan",
    term: "3+1 Tahun / 100.000 km",
    scope:
      "Menanggung cacat produksi pada powertrain, sasis, kelistrikan, dan sistem infotainment bawaan pabrik.",
    preSaleValue:
      "Usulan SLA nasional 3 hari kerja dan banding HMID HQ menghilangkan perbedaan keputusan antar-dealer.",
  },
  {
    id: "free-maintenance",
    title: "Gratis Jasa & Suku Cadang Servis Berkala",
    term: "Hingga 4-5 Tahun / 60.000-75.000 km",
    scope:
      "Gratis jasa perawatan dan komponen habis pakai berkala sesuai program penjualan model di dealer resmi HMID.",
    preSaleValue:
      "Menjaga pengeluaran servis rutin Tahun 1-5 tetap terukur dan otomatis tercatat di riwayat jual kembali Bluelink.",
  },
  {
    id: "parts-24h",
    title: "Jaminan Ketersediaan Suku Cadang 24 Jam",
    term: "1x24 Jam (500 SKU Prioritas)",
    scope:
      "Jaminan pengiriman dari Parts Center Cikarang untuk komponen fast-moving EV, rem, suspensi, dan bodi.",
    preSaleValue:
      "Menjawab langsung keluhan masa tunggu suku cadang yang sering muncul pada ulasan pembeli di Indonesia.",
  },
  {
    id: "rsa-mobile",
    title: "Roadside Assistance & Mobile Charging 24 Jam",
    term: "Layanan 24/7 Nasional",
    scope:
      "Layanan derek darurat, bantuan ban kempes, dan pengisian darurat EV melalui Call Center 0 800 1 878 878.",
    preSaleValue:
      "Memberi rasa aman bagi keluarga pengguna EV baru saat bepergian antarkota di Jawa dan Sumatra.",
  },
];

export const FIVE_YEAR_SERVICE_SCHEDULE: ServiceScheduleRow[] = [
  {
    intervalKm: "15.000 km (Thn 1)",
    evTasks: "Filter kabin PM2.5, rotasi ban, cek BMS SoH dan rem",
    evEstimateIdr: "Rp0 (Program Gratis)",
    hybridTasks: "Oli dan filter mesin, cek cairan pendingin hybrid, cek rem",
    hybridEstimateIdr: "Rp0 (Program Gratis)",
    iceTasks: "Oli dan filter mesin, inspeksi filter udara, cek transmisi iVT",
    iceEstimateIdr: "Rp0 (Program Gratis)",
  },
  {
    intervalKm: "30.000 km (Thn 2)",
    evTasks: "Minyak rem, filter kabin, cek kabel tegangan tinggi dan sistem pendingin",
    evEstimateIdr: "Rp0 (Program Gratis)",
    hybridTasks: "Oli mesin, filter udara dan kabin, minyak rem, uji aki 12V",
    hybridEstimateIdr: "Rp0 (Program Gratis)",
    iceTasks: "Oli mesin, filter udara/kabin, minyak rem, pembersihan throttle",
    iceEstimateIdr: "Rp0 (Program Gratis)",
  },
  {
    intervalKm: "45.000 km (Thn 3)",
    evTasks: "Filter kabin, cek oli reduction gear, spooring dan balancing",
    evEstimateIdr: "Rp0 - Rp650.000",
    hybridTasks: "Oli dan filter mesin, cek busi, belt, serta pendingin inverter",
    hybridEstimateIdr: "Rp0 - Rp1.850.000",
    iceTasks: "Oli dan filter mesin, ganti busi, cek kampas rem",
    iceEstimateIdr: "Rp1.950.000",
  },
  {
    intervalKm: "60.000 km (Thn 4)",
    evTasks: "Cairan pendingin baterai konduktivitas rendah, minyak rem, filter kabin",
    evEstimateIdr: "Rp1.850.000",
    hybridTasks: "Servis besar: oli, busi, oli transmisi, seluruh filter",
    hybridEstimateIdr: "Rp4.200.000",
    iceTasks: "Servis besar: oli, oli iVT, busi, filter bahan bakar, kampas rem",
    iceEstimateIdr: "Rp4.850.000",
  },
  {
    intervalKm: "75.000 - 90.000 km (Thn 5)",
    evTasks: "Filter kabin, penggantian aki bantu 12V AGM, pencatatan keseimbangan BMS",
    evEstimateIdr: "Rp2.450.000",
    hybridTasks: "Servis oli, aki bantu 12V, kampas rem, kuras cairan pendingin",
    hybridEstimateIdr: "Rp5.400.000",
    iceTasks: "Servis oli, drive belt, kampas rem, bushing suspensi",
    iceEstimateIdr: "Rp5.900.000",
  },
];
