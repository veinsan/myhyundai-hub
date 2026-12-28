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
    subtitle: "Explore, worry about nothing. 3-row family EV SUV from Rp388 million OTR Jakarta.",
    imageSrc: "/images/hyundai/neira-hero.jpg",
    imageAlt: "Hyundai NEIRA white electric 3-row SUV parked beside an Indonesian lake with a family",
    primaryCtaLabel: "Launch 3D Cabin Simulator",
    primaryCtaHref: "/cabin?model=neira-ev",
    secondaryCtaLabel: "Calculate 5-Year TCO",
    secondaryCtaHref: "/tco",
  },
  {
    id: "stargazer-cartenz",
    title: "STARGAZER Cartenz",
    subtitle: "Mulai dari Rp 241,4 juta. Compare 7-seat ICE MPV cabin space and 5-year regional taxes against EV.",
    imageSrc: "/images/hyundai/stargazer-hero.jpg",
    imageAlt: "Hyundai STARGAZER Cartenz family MPV",
    primaryCtaLabel: "Compare in 3D Simulator",
    primaryCtaHref: "/cabin?model=stargazer-cartenz",
    secondaryCtaLabel: "Compare TCO vs NEIRA",
    secondaryCtaHref: "/tco?compare=stargazer-cartenz",
  },
  {
    id: "santa-fe-xrt",
    title: "The all-new SANTA FE XRT.",
    subtitle: "Adventure with class. Inspect regional PKB/BBNKB opsen and Bluelink ownership transparency.",
    imageSrc: "/images/hyundai/santafe-hero.jpg",
    imageAlt: "The all-new Hyundai SANTA FE XRT SUV",
    primaryCtaLabel: "Explore 5-Year Regional TCO",
    primaryCtaHref: "/tco",
    secondaryCtaLabel: "After-Sales Trust Hub",
    secondaryCtaHref: "/service",
  },
  {
    id: "new-creta",
    title: "The new CRETA",
    subtitle: "Be Unstoppable. Estimate your trade-in value and preview 3-day national warranty SLA tracking.",
    imageSrc: "/images/hyundai/creta-hero.jpg",
    imageAlt: "The new Hyundai CRETA compact SUV",
    primaryCtaLabel: "Estimate Trade-In Value",
    primaryCtaHref: "/resale",
    secondaryCtaLabel: "Check 24h Genuine Parts",
    secondaryCtaHref: "/service",
  },
];

export const HYUNDAI_SHOWCASE_CARS: HyundaiShowcaseCar[] = [
  {
    id: "neira-ev",
    vehicleSpecId: "neira-ev",
    name: "NEIRA",
    category: ["all", "new-favorite", "electrified", "family"],
    startingPriceLabel: "Rp 388,000,000",
    imageSrc: "/images/hyundai/neira-hero.jpg",
    isPhotoCard: true,
    specLine: "BEV 7-Seater | 42-51.4 kWh | 200 mm Ground Clearance | 0% PKB/BBNKB",
    has3DSim: true,
    simHref: "/cabin?model=neira-ev",
    tcoHref: "/tco",
  },
  {
    id: "ioniq5",
    vehicleSpecId: "ioniq5",
    name: "IONIQ 5",
    category: ["all", "electrified"],
    startingPriceLabel: "Rp 809,000,000",
    imageSrc: "/images/hyundai/ioniq5-thumb.png",
    specLine: "BEV 5-Seater | 58-72.6 kWh E-GMP | 3,000 mm Wheelbase | 527-1,587 L",
    has3DSim: true,
    simHref: "/cabin?model=ioniq5",
    tcoHref: "/tco?compare=ioniq5",
  },
  {
    id: "stargazer-cartenz",
    vehicleSpecId: "stargazer-cartenz",
    name: "STARGAZER Cartenz",
    category: ["all", "new-favorite", "family"],
    startingPriceLabel: "Rp 241,400,000",
    imageSrc: "/images/hyundai/stargazer-thumb.png",
    specLine: "1.5L MPI iVT | 7-Seater MPV | 200-585 L Cargo | Hyundai Bluelink",
    has3DSim: true,
    simHref: "/cabin?model=stargazer-cartenz",
    tcoHref: "/tco?compare=stargazer-cartenz",
  },
  {
    id: "kona-ev",
    vehicleSpecId: "kona-ev",
    name: "The all-new KONA Electric",
    category: ["all", "electrified"],
    startingPriceLabel: "Rp 565,250,000",
    imageSrc: "/images/hyundai/kona-thumb.png",
    specLine: "BEV 5-Seater | HLI Local Battery Cells | 466-1,300 L | Indoor V2L",
    has3DSim: false,
    simHref: "/tco?compare=kona-ev",
    tcoHref: "/tco?compare=kona-ev",
  },
  {
    id: "creta",
    name: "The new CRETA",
    category: ["all", "new-favorite"],
    startingPriceLabel: "Rp 307,800,000",
    imageSrc: "/images/hyundai/creta-thumb.png",
    specLine: "1.5L MPI / Turbo GDi | 5-Seater Compact SUV | Hyundai SmartSense",
    has3DSim: false,
    simHref: "/resale",
    tcoHref: "/tco",
  },
  {
    id: "santa-fe",
    name: "The all-new SANTA FE",
    category: ["all", "family"],
    startingPriceLabel: "Rp 735,800,000",
    imageSrc: "/images/hyundai/santafe-thumb.png",
    specLine: "2.5 GDi / 1.6T-GDi Hybrid | 3-Row Premium SUV | Panoramic Display",
    has3DSim: false,
    simHref: "/tco",
    tcoHref: "/tco",
  },
];

export const HYUNDAI_NEWS_ITEMS: HyundaiNewsItem[] = [
  {
    id: "news-gaw-2026",
    date: "2026",
    category: "Pre-Booking & Launch",
    title: "NEIRA Siap Dipesan: Hyundai Buka Pre-Booking SUV Listrik 3-Baris di GAW 2026",
    excerpt:
      "Dirakit lokal di pabrik HMMI Cikarang mulai Rp388 juta OTR Jakarta, lengkap dengan opsi baterai modular dan transparansi kepemilikan myHyundai Hub.",
    imageSrc: "/images/hyundai/neira-news1.jpg",
    href: "/cabin?model=neira-ev",
  },
  {
    id: "news-banda-neira",
    date: "2026",
    category: "Buktikan, NEIRA!",
    title: "Dari Kilometer Nol Banda Aceh Hingga Jakarta: Hyundai NEIRA Lanjutkan Perjalanan",
    excerpt:
      "Pengujian jarak jauh lintas pulau membuktikan efisiensi konsumsi daya EV dan ketangguhan ground clearance 200 mm di kondisi jalan Indonesia.",
    imageSrc: "/images/hyundai/neira-news2.jpg",
    href: "/tco",
  },
  {
    id: "news-daily-mobility",
    date: "2026",
    category: "Mobilitas Keluarga",
    title: "Hyundai NEIRA Dirancang Khusus untuk Kebutuhan Mobilitas Harian Keluarga Indonesia",
    excerpt:
      "Kabin 7-penumpang fleksibel, 24-hour genuine parts Cikarang, serta Bluelink Battery Health Passport untuk menjaga nilai jual kembali jangka panjang.",
    imageSrc: "/images/hyundai/neira-news3.jpg",
    href: "/resale",
  },
];
