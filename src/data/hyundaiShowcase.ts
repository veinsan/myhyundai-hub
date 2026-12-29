export interface HyundaiHeroSlide {
  id: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
}

export interface HyundaiShowcaseCar {
  id: string;
  vehicleSpecId?: string;
  name: string;
  category: ("all" | "new-favorite" | "electrified" | "family")[];
  startingPriceLabel: string;
  imageSrc: string;
  isPhotoCard?: boolean;
  specLine: string;
  has3DSim: boolean;
  simHref: string;
  tcoHref: string;
}

export interface HyundaiNewsItem {
  id: string;
  date: string;
  category: string;
  title: string;
  excerpt: string;
  imageSrc: string;
  href: string;
}

export const HYUNDAI_HERO_SLIDES: HyundaiHeroSlide[] = [
  {
    id: "neira",
    title: "NEIRA",
    subtitle:
      "SUV listrik 3 baris untuk keluarga Indonesia mulai Rp388 juta OTR Jakarta. Uji ruang kabin 3D dan hitung penghematan TCO 5 tahun secara langsung.",
    imageSrc: "/images/hyundai/neira-hero.jpg",
    imageAlt: "Hyundai NEIRA SUV listrik putih 3 baris di tepi danau bersama keluarga",
    primaryCtaLabel: "Buka Simulasi Kabin 3D",
    primaryCtaHref: "/cabin?model=neira-ev",
    secondaryCtaLabel: "Hitung TCO 5 Tahun",
    secondaryCtaHref: "/tco",
  },
  {
    id: "stargazer-cartenz",
    title: "STARGAZER Cartenz",
    subtitle:
      "Mulai Rp241,4 juta OTR Jakarta. Bandingkan ruang kabin 7 penumpang MPV bensin dan total pajak daerah 5 tahun melawan EV.",
    imageSrc: "/images/hyundai/stargazer-hero.jpg",
    imageAlt: "Hyundai STARGAZER Cartenz MPV keluarga",
    primaryCtaLabel: "Bandingkan di Simulasi 3D",
    primaryCtaHref: "/cabin?model=stargazer-cartenz",
    secondaryCtaLabel: "Bandingkan TCO vs NEIRA",
    secondaryCtaHref: "/tco?compare=stargazer-cartenz",
  },
  {
    id: "santa-fe-xrt",
    title: "The All-New SANTA FE Hybrid",
    subtitle:
      "Lihat cara kerja mesin 1.6T-GDi Parallel-Series Hybrid pada kecepatan macet, cruising, hingga tol, lalu bandingkan pajak daerah dan biaya servisnya.",
    imageSrc: "/images/hyundai/santafe-hero.jpg",
    imageAlt: "The all-new Hyundai SANTA FE SUV",
    primaryCtaLabel: "Simulasi Powertrain Hybrid",
    primaryCtaHref: "/powertrain",
    secondaryCtaLabel: "Cek TCO 5 Tahun",
    secondaryCtaHref: "/tco",
  },
  {
    id: "new-creta",
    title: "The New CRETA",
    subtitle:
      "Hitung estimasi nilai Trade-In mobil lama Anda tanpa input data pribadi, lalu cek ketersediaan suku cadang asli 24 jam.",
    imageSrc: "/images/hyundai/creta-hero.jpg",
    imageAlt: "The new Hyundai CRETA SUV kompak",
    primaryCtaLabel: "Hitung Estimasi Trade-In",
    primaryCtaHref: "/resale",
    secondaryCtaLabel: "Cek Suku Cadang 24 Jam",
    secondaryCtaHref: "/service",
  },
];

export const HYUNDAI_SHOWCASE_CARS: HyundaiShowcaseCar[] = [
  {
    id: "neira-ev",
    vehicleSpecId: "neira-ev",
    name: "NEIRA",
    category: ["all", "new-favorite", "electrified", "family"],
    startingPriceLabel: "Rp388.000.000",
    imageSrc: "/images/hyundai/neira-hero.jpg",
    isPhotoCard: true,
    specLine: "BEV 7-Seater | 42-51,4 kWh | Ground Clearance 200 mm | 0% PKB/BBNKB",
    has3DSim: true,
    simHref: "/cabin?model=neira-ev",
    tcoHref: "/tco",
  },
  {
    id: "ioniq5",
    vehicleSpecId: "ioniq5",
    name: "IONIQ 5",
    category: ["all", "electrified"],
    startingPriceLabel: "Rp809.000.000",
    imageSrc: "/images/hyundai/ioniq5-thumb.png",
    specLine: "BEV 5-Seater | 58-72,6 kWh E-GMP | Wheelbase 3.000 mm | Bagasi 527-1.587 L",
    has3DSim: true,
    simHref: "/cabin?model=ioniq5",
    tcoHref: "/tco?compare=ioniq5",
  },
  {
    id: "stargazer-cartenz",
    vehicleSpecId: "stargazer-cartenz",
    name: "STARGAZER Cartenz",
    category: ["all", "new-favorite", "family"],
    startingPriceLabel: "Rp241.400.000",
    imageSrc: "/images/hyundai/stargazer-thumb.png",
    specLine: "1.5L MPI iVT | MPV 7-Seater | Bagasi 200-585 L | Hyundai Bluelink",
    has3DSim: true,
    simHref: "/cabin?model=stargazer-cartenz",
    tcoHref: "/tco?compare=stargazer-cartenz",
  },
  {
    id: "kona-ev",
    vehicleSpecId: "kona-ev",
    name: "The All-New KONA Electric",
    category: ["all", "electrified"],
    startingPriceLabel: "Rp565.250.000",
    imageSrc: "/images/hyundai/kona-thumb.png",
    specLine: "BEV 5-Seater | Sel Baterai Lokal HLI | Bagasi 466-1.300 L | Indoor V2L",
    has3DSim: false,
    simHref: "/tco?compare=kona-ev",
    tcoHref: "/tco?compare=kona-ev",
  },
  {
    id: "creta",
    name: "The New CRETA",
    category: ["all", "new-favorite"],
    startingPriceLabel: "Rp307.800.000",
    imageSrc: "/images/hyundai/creta-thumb.png",
    specLine: "1.5L MPI / Turbo GDi | Compact SUV 5-Seater | Hyundai SmartSense",
    has3DSim: false,
    simHref: "/resale",
    tcoHref: "/tco",
  },
  {
    id: "santa-fe",
    name: "The All-New SANTA FE",
    category: ["all", "family"],
    startingPriceLabel: "Rp735.800.000",
    imageSrc: "/images/hyundai/santafe-thumb.png",
    specLine: "2.5 GDi / 1.6T-GDi Hybrid | SUV 3 Baris | Panoramic Curved Display",
    has3DSim: false,
    simHref: "/powertrain",
    tcoHref: "/tco",
  },
];

export const HYUNDAI_NEWS_ITEMS: HyundaiNewsItem[] = [
  {
    id: "news-gaw-2026",
    date: "2026",
    category: "Pre-Booking & Peluncuran",
    title: "NEIRA Siap Dipesan: Hyundai Buka Pre-Booking SUV Listrik 3 Baris di GAW 2026",
    excerpt:
      "Dirakit lokal di pabrik HMMI Cikarang mulai Rp388 juta OTR Jakarta, lengkap dengan baterai modular dan panduan kepemilikan transparan di myHyundai Hub.",
    imageSrc: "/images/hyundai/neira-news1.jpg",
    href: "/cabin?model=neira-ev",
  },
  {
    id: "news-banda-neira",
    date: "2026",
    category: "Buktikan, NEIRA!",
    title: "Dari Kilometer Nol Banda Aceh hingga Jakarta: Hyundai NEIRA Lanjutkan Perjalanan",
    excerpt:
      "Uji jalan lintas pulau menguji efisiensi konsumsi listrik EV dan ketangguhan ground clearance 200 mm pada berbagai kondisi jalan di Indonesia.",
    imageSrc: "/images/hyundai/neira-news2.jpg",
    href: "/tco",
  },
  {
    id: "news-daily-mobility",
    date: "2026",
    category: "Mobilitas Keluarga",
    title: "Hyundai NEIRA Dirancang untuk Kebutuhan Harian Keluarga Indonesia",
    excerpt:
      "Kabin 7 penumpang yang fleksibel, jaminan suku cadang asli 24 jam dari Cikarang, serta Bluelink Battery Health Passport untuk menjaga nilai jual kembali.",
    imageSrc: "/images/hyundai/neira-news3.jpg",
    href: "/resale",
  },
];
