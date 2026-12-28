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
  hours: "24 Hours / 7 Days (Toll-Free Indonesia)",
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
    hours: "Mon - Sat 08:30 - 17:00 WIB | Sun 09:00 - 15:00 WIB",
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
    hours: "Mon - Sat 08:30 - 17:00 WIB",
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
    hours: "Mon - Sat 08:30 - 17:00 WIB | Sun 09:00 - 16:00 WIB",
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
    area: "Bandung Pusat (West Java)",
    address: "Jl. Cihampelas No. 6, Bandung, Jawa Barat 40116",
    phone: "(022) 426-5555",
    phoneHref: "tel:+62224265555",
    hours: "Mon - Sat 08:30 - 17:00 WIB",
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
    area: "Bandung Timur (West Java)",
    address: "Jl. Soekarno Hatta No. 625, Bandung, Jawa Barat",
    phone: "(022) 7351-2999",
    phoneHref: "tel:+622273512999",
    hours: "Mon - Sat 08:30 - 17:00 WIB",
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
    area: "Surabaya Pusat (East Java)",
    address: "Jl. Basuki Rahmat No. 14, Kedungdoro, Tegalsari, Surabaya 60261",
    phone: "0822-3167-7095",
    phoneHref: "tel:+6282231677095",
    hours: "Mon - Sat 08:30 - 17:00 WIB",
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
    area: "Surabaya Barat (East Java)",
    address: "Jl. Mayjen HR. Muhammad No. 35C, Sonokwijenan, Sukomanunggal, Surabaya",
    phone: "0813-8600-5011",
    phoneHref: "tel:+6281386005011",
    hours: "Mon - Sat 08:30 - 17:00 WIB",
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
    area: "Semarang Barat (Central Java)",
    address: "Jl. Madukoro No. 4-5 (Komplek PRPP), Tawangsari, Semarang Barat 50144",
    phone: "(024) 761-0088",
    phoneHref: "tel:+62247610088",
    hours: "Mon - Sat 08:30 - 17:00 WIB",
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
    hours: "Mon - Sat 08:30 - 17:00 WIB",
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
    area: "Rappocini (South Sulawesi)",
    address: "Jl. A. P. Pettarani No. 55, Buakana, Rappocini, Kota Makassar 90222",
    phone: "0813-7776-9994",
    phoneHref: "tel:+6281377769994",
    hours: "Mon - Sat 08:30 - 17:00 WITA",
    services: ["3S Showroom & Service", "EV Fast Charger"],
    availableModels: ["neira-ev", "kona-ev", "stargazer-cartenz", "santa-fe", "creta"],
    testDriveUnits: ["Hyundai NEIRA Prime", "STARGAZER Cartenz", "SANTA FE Hybrid"],
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Hyundai+Pettarani+Makassar",
  },
];

export const HYUNDAI_WARRANTY_COVERAGE: WarrantyCoverageItem[] = [
  {
    id: "ev-battery",
    title: "EV High-Voltage Battery Warranty",
    term: "8 Years / 160,000 km",
    scope: "Covers battery pack degradation below 70% SoH and modular cell defects (NEIRA, IONIQ 5, KONA Electric).",
    preSaleValue: "Eliminates full-pack fear; post-warranty modular swap costs Rp15M-Rp40M vs Rp300M-Rp400M full pack.",
  },
  {
    id: "basic-vehicle",
    title: "Basic Vehicle Warranty",
    term: "3+1 Years / 100,000 km",
    scope: "Covers manufacturing defects across powertrain, chassis, electronics, and factory infotainment.",
    preSaleValue: "Proposed national 3-business-day SLA and HMID HQ appeal remove inconsistent dealer rulings.",
  },
  {
    id: "free-maintenance",
    title: "Free Periodic Maintenance & Parts",
    term: "Up to 4-5 Years / 60,000-75,000 km",
    scope: "Complimentary labor and scheduled consumables per model sales program at official HMID dealers.",
    preSaleValue: "Keeps Year 1-5 routine service cash outlay predictable and logs official Bluelink resale history.",
  },
  {
    id: "parts-24h",
    title: "24-Hour Genuine Parts Availability",
    term: "1x24 Hours (500 Priority SKUs)",
    scope: "Parts Center Cikarang dispatch guarantee covering fast-moving EV, braking, suspension, and body parts.",
    preSaleValue: "Directly resolves historical spare part wait times cited in Indonesian buyer reviews.",
  },
  {
    id: "rsa-mobile",
    title: "24-Hour Roadside Assistance & Mobile Charging",
    term: "24/7 Nationwide Coverage",
    scope: "Emergency towing, flat-tire support, and mobile EV rescue charging via Call Center 0 800 1 878 878.",
    preSaleValue: "Gives first-time EV families peace of mind on intercity Java and Sumatra routes.",
  },
];

export const FIVE_YEAR_SERVICE_SCHEDULE: ServiceScheduleRow[] = [
  {
    intervalKm: "15,000 km (Yr 1)",
    evTasks: "Cabin PM2.5 filter, tire rotation, BMS SoH & brake check",
    evEstimateIdr: "Rp0 (Free Program)",
    hybridTasks: "Engine oil & filter, hybrid coolant check, brake check",
    hybridEstimateIdr: "Rp0 (Free Program)",
    iceTasks: "Engine oil & filter, air filter inspection, iVT check",
    iceEstimateIdr: "Rp0 (Free Program)",
  },
  {
    intervalKm: "30,000 km (Yr 2)",
    evTasks: "Brake fluid, cabin filter, HV harness & cooling loop check",
    evEstimateIdr: "Rp0 (Free Program)",
    hybridTasks: "Engine oil, air & cabin filter, brake fluid, 12V battery test",
    hybridEstimateIdr: "Rp0 (Free Program)",
    iceTasks: "Engine oil, air/cabin filter, brake fluid, throttle clean",
    iceEstimateIdr: "Rp0 (Free Program)",
  },
  {
    intervalKm: "45,000 km (Yr 3)",
    evTasks: "Cabin filter, reduction gear oil check, tire alignment",
    evEstimateIdr: "Rp0 - Rp650,000",
    hybridTasks: "Engine oil & filter, spark plug inspect, belt & inverter coolant",
    hybridEstimateIdr: "Rp0 - Rp1,850,000",
    iceTasks: "Engine oil & filter, spark plugs, brake pad inspect",
    iceEstimateIdr: "Rp1,950,000",
  },
  {
    intervalKm: "60,000 km (Yr 4)",
    evTasks: "Low-conductivity EV battery coolant, brake fluid, cabin filter",
    evEstimateIdr: "Rp1,850,000",
    hybridTasks: "Major service: oil, spark plugs, transmission fluid, filters",
    hybridEstimateIdr: "Rp4,200,000",
    iceTasks: "Major service: oil, iVT fluid, spark plugs, fuel filter, pads",
    iceEstimateIdr: "Rp4,850,000",
  },
  {
    intervalKm: "75,000 - 90,000 km (Yr 5)",
    evTasks: "Cabin filter, 12V AGM battery replacement, BMS balance log",
    evEstimateIdr: "Rp2,450,000",
    hybridTasks: "Oil service, 12V aux battery, brake pads, coolant flush",
    hybridEstimateIdr: "Rp5,400,000",
    iceTasks: "Oil service, drive belt, brake pads, suspension bushings",
    iceEstimateIdr: "Rp5,900,000",
  },
];
