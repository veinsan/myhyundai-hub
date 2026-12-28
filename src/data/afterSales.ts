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
    | "EV High-Voltage & Cooling"
    | "Braking & Safety"
    | "Suspension & Steering"
    | "Body & Lighting"
    | "Periodic Maintenance";
  compatibleModels: string[];
  cikarangStockStatus: "In Stock - 24h Guarantee" | "Dealer Hub Stock" | "Indent 3-5 Days";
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
    componentCategory: "ICCU / On-Board Charging Module",
    submittedDate: "2026-12-23",
    slaDeadlineLabel: "Answered in 1.5 business days (Within 3-day SLA)",
    slaHoursRemaining: 0,
    status: "approved",
    standardRuleCode: "HMID-EV-STD-04",
    decisionSummary:
      "Approved under standardized national EV powertrain coverage (8 years / 160,000 km). Replacement unit dispatched from Parts Center Cikarang.",
    dealerNote: "Diagnostic DTC logged via GDS Smart and auto-matched against national policy.",
    canAppealToHq: false,
  },
  {
    claimId: "HMID-WC-2026-8904",
    vehicleModel: "Hyundai STARGAZER Cartenz Prime",
    modelYear: 2025,
    dealerOrigin: "Hyundai Bandung Soekarno-Hatta",
    componentCategory: "Front Strut Mount & Steering Rack Bushing",
    submittedDate: "2026-12-26",
    slaDeadlineLabel: "18 business hours remaining (3-business-day SLA)",
    slaHoursRemaining: 18,
    status: "in-review",
    standardRuleCode: "HMID-CH-STD-12",
    decisionSummary:
      "Centralized HMID technical desk reviewing dealer video inspection to ensure identical ruling across West Java and Jabodetabek dealers.",
    dealerNote: "Awaiting automated cross-check against national wear-and-tear tolerance matrix.",
    canAppealToHq: false,
  },
  {
    claimId: "HMID-WC-2026-8792",
    vehicleModel: "Hyundai CRETA Prime",
    modelYear: 2023,
    dealerOrigin: "Hyundai Surabaya HR Muhammad",
    componentCategory: "IVT Transmission Solenoid Assembly",
    submittedDate: "2026-12-24",
    slaDeadlineLabel: "Dealer rejection issued in 2 days (Eligible for HQ Appeal)",
    slaHoursRemaining: 0,
    status: "dealer-rejected",
    standardRuleCode: "HMID-PT-EX-07",
    decisionSummary:
      "Dealer initially rejected claim citing a 1,100 km delay on the 30,000 km oil inspection. National policy grants a 1,500 km grace buffer when official service history is otherwise intact.",
    dealerNote:
      "Written rejection reason logged automatically. Owner may trigger one-click HMID HQ escalation for binding national review within 3 business days.",
    canAppealToHq: true,
  },
];

export const PRIORITY_PARTS_CATALOG: PriorityPartSku[] = [
  {
    sku: "37513-NE100",
    name: "Single Modular Battery Cell Block (NEIRA 51.4 kWh)",
    category: "EV High-Voltage & Cooling",
    compatibleModels: ["Hyundai NEIRA"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "Same-day Cikarang dispatch (<= 24h Java hub)",
    indicativePriceIdr: 24_500_000,
    priority500List: true,
  },
  {
    sku: "36401-GI050",
    name: "Integrated Charging Control Unit (ICCU)",
    category: "EV High-Voltage & Cooling",
    compatibleModels: ["Hyundai IONIQ 5", "Hyundai KONA Electric"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "24h priority air/land courier from Cikarang",
    indicativePriceIdr: 19_800_000,
    priority500List: true,
  },
  {
    sku: "25100-NE210",
    name: "Electric Battery Thermal Coolant Pump",
    category: "EV High-Voltage & Cooling",
    compatibleModels: ["Hyundai NEIRA", "Hyundai KONA Electric"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "24h Cikarang Parts Center guarantee",
    indicativePriceIdr: 3_450_000,
    priority500List: true,
  },
  {
    sku: "91680-GI300",
    name: "High-Voltage Charge Port Actuator Assembly",
    category: "EV High-Voltage & Cooling",
    compatibleModels: ["Hyundai IONIQ 5", "Hyundai NEIRA"],
    cikarangStockStatus: "Dealer Hub Stock",
    dispatchWindow: "24h regional hub transfer",
    indicativePriceIdr: 2_890_000,
    priority500List: true,
  },
  {
    sku: "58101-NE000",
    name: "Front Ceramic Brake Pad Set (Regen-Tuned)",
    category: "Braking & Safety",
    compatibleModels: ["Hyundai NEIRA", "Hyundai KONA Electric"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "24h Cikarang Parts Center guarantee",
    indicativePriceIdr: 1_240_000,
    priority500List: true,
  },
  {
    sku: "58101-BV100",
    name: "Front Brake Pad Kit (MPV / Compact SUV)",
    category: "Braking & Safety",
    compatibleModels: ["Hyundai STARGAZER Cartenz", "Hyundai CRETA"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "In stock at 95% of authorized dealers",
    indicativePriceIdr: 890_000,
    priority500List: true,
  },
  {
    sku: "58920-NE400",
    name: "ABS / ESC Wheel Speed Sensor (Front)",
    category: "Braking & Safety",
    compatibleModels: ["Hyundai NEIRA", "Hyundai STARGAZER Cartenz"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "24h Cikarang Parts Center guarantee",
    indicativePriceIdr: 760_000,
    priority500List: true,
  },
  {
    sku: "54651-NE010",
    name: "Front MacPherson Strut Shock Absorber",
    category: "Suspension & Steering",
    compatibleModels: ["Hyundai NEIRA"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "24h Cikarang Parts Center guarantee",
    indicativePriceIdr: 1_950_000,
    priority500List: true,
  },
  {
    sku: "56500-BV210",
    name: "MDPS Electric Steering Rack Tie-Rod End",
    category: "Suspension & Steering",
    compatibleModels: ["Hyundai STARGAZER Cartenz", "Hyundai CRETA"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "24h Cikarang Parts Center guarantee",
    indicativePriceIdr: 685_000,
    priority500List: true,
  },
  {
    sku: "54500-GI100",
    name: "Front Lower Control Arm Assembly",
    category: "Suspension & Steering",
    compatibleModels: ["Hyundai IONIQ 5"],
    cikarangStockStatus: "Dealer Hub Stock",
    dispatchWindow: "24h Jabodetabek / 48h outer Java",
    indicativePriceIdr: 2_620_000,
    priority500List: true,
  },
  {
    sku: "92101-NE300",
    name: "LED Horizon Headlamp Assembly (Left)",
    category: "Body & Lighting",
    compatibleModels: ["Hyundai NEIRA"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "24h Cikarang Parts Center guarantee",
    indicativePriceIdr: 6_450_000,
    priority500List: true,
  },
  {
    sku: "87610-BV400",
    name: "Power Folding Wing Mirror with BVM Camera",
    category: "Body & Lighting",
    compatibleModels: ["Hyundai NEIRA", "Hyundai STARGAZER Cartenz"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "24h Cikarang Parts Center guarantee",
    indicativePriceIdr: 3_180_000,
    priority500List: true,
  },
  {
    sku: "86511-GI200",
    name: "Front Bumper Cover (Unpainted Prime)",
    category: "Body & Lighting",
    compatibleModels: ["Hyundai IONIQ 5"],
    cikarangStockStatus: "Indent 3-5 Days",
    dispatchWindow: "3-5 business days (body shop fulfillment)",
    indicativePriceIdr: 5_400_000,
    priority500List: false,
  },
  {
    sku: "97133-NE000",
    name: "PM2.5 Activated Carbon Cabin Air Filter",
    category: "Periodic Maintenance",
    compatibleModels: ["Hyundai NEIRA", "Hyundai KONA Electric", "Hyundai IONIQ 5"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "Ready at dealer & Cikarang warehouse",
    indicativePriceIdr: 315_000,
    priority500List: true,
  },
  {
    sku: "26300-35505",
    name: "Genuine Engine Oil Filter (Smartstream 1.5L)",
    category: "Periodic Maintenance",
    compatibleModels: ["Hyundai STARGAZER Cartenz", "Hyundai CRETA"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "Ready at all authorized dealers",
    indicativePriceIdr: 95_000,
    priority500List: true,
  },
  {
    sku: "37110-EV12V",
    name: "12V Auxiliary AGM Battery (EV Systems)",
    category: "Periodic Maintenance",
    compatibleModels: ["Hyundai NEIRA", "Hyundai IONIQ 5", "Hyundai KONA Electric"],
    cikarangStockStatus: "In Stock - 24h Guarantee",
    dispatchWindow: "24h Cikarang Parts Center guarantee",
    indicativePriceIdr: 2_150_000,
    priority500List: true,
  },
];

export const SAMPLE_NEIRA_ORDERS: NeiraOrderRecord[] = [
  {
    orderId: "ORD-NR-2026-1048",
    variant: "Hyundai NEIRA Prime 51.4 kWh (7-Seat)",
    exteriorColor: "Hyundai Deep Blue",
    deliveryCity: "Jakarta Selatan",
    estimatedHandover: "14 January 2027",
    wallChargerStatus: "7.4 kW AC Home Wallbox Scheduled (9 Jan 2027)",
    plnUpgradeStatus: "PLN R-2 5,500 VA -> 7,700 VA Approved",
    steps: [
      {
        id: "st-1",
        label: "Pre-Booking Confirmed",
        detail: "Allocation locked in Batch 1 (1,000 launch quota) with transparent OTR breakdown.",
        dateLabel: "12 Dec 2026",
        state: "completed",
      },
      {
        id: "st-2",
        label: "HMMI Cikarang Assembly & QA",
        detail: "Body, 51.4 kWh modular pack installation, and Bluelink initial telemetry passed.",
        dateLabel: "22 Dec 2026",
        state: "completed",
      },
      {
        id: "st-3",
        label: "Home Wall-Charger & PLN Readiness",
        detail: "Certified electrical partner completed site survey; installation scheduled before handover.",
        dateLabel: "09 Jan 2027",
        state: "current",
      },
      {
        id: "st-4",
        label: "Pre-Delivery Inspection & Handover",
        detail: "STNK zero-PKB/BBNKB registration completed and Bluelink Battery Passport activated.",
        dateLabel: "14 Jan 2027",
        state: "upcoming",
      },
    ],
  },
  {
    orderId: "ORD-NR-2026-1192",
    variant: "Hyundai NEIRA Style 51.4 kWh (Fleet 12 Units)",
    exteriorColor: "Creamy White Pearl",
    deliveryCity: "Semarang (Central Java)",
    estimatedHandover: "28 January 2027",
    wallChargerStatus: "2x 22 kW Commercial Depot Chargers Surveyed",
    plnUpgradeStatus: "PLN B-2 Commercial Panel Review",
    steps: [
      {
        id: "st-f1",
        label: "Fleet PO & HCFI Corporate Approval",
        detail: "12-unit shuttle allocation approved with consolidated TCO service contract.",
        dateLabel: "18 Dec 2026",
        state: "completed",
      },
      {
        id: "st-f2",
        label: "HMMI Cikarang Production Slot",
        detail: "Batch assembly in progress at Deltamas plant (Units 1-12).",
        dateLabel: "06 Jan 2027",
        state: "current",
      },
      {
        id: "st-f3",
        label: "Depot Charging Commissioning",
        detail: "Load-balanced depot AC chargers installed with Bluelink Fleet dashboard.",
        dateLabel: "19 Jan 2027",
        state: "upcoming",
      },
      {
        id: "st-f4",
        label: "Central Java Samsat & Fleet Delivery",
        detail: "Zero-PKB/BBNKB EV plates issued and driver orientation completed.",
        dateLabel: "28 Jan 2027",
        state: "upcoming",
      },
    ],
  },
];
