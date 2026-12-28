export interface RegionalTaxProfile {
  cityId: string;
  cityName: string;
  provinceName: string;
  /** First-vehicle provincial PKB base rate (decimal, e.g. 0.02 = 2%) */
  pkbBaseRate: number;
  /** First-ownership provincial BBNKB base rate (decimal, e.g. 0.125 = 12.5%) */
  bbnkbBaseRate: number;
  /** Regency/City opsen surcharge on PKB & BBNKB under UU HKPD (0 for DKI Jakarta, 0.66 elsewhere) */
  opsenRate: number;
  /** Pure BEV exemption from PKB & BBNKB under UU HKPD / regional Perda */
  evExemptPkb: boolean;
  evExemptBbnkb: boolean;
  /** Mandatory Jasa Raharja annual contribution (applies to EV, HEV, and ICE) */
  swdklljAnnualIdr: number;
  /** First-year PNBP STNK, TNKB, BPKB administration fee */
  firstYearAdminIdr: number;
  /** Annual STNK ratification admin */
  annualAdminIdr: number;
  /** Regional Pertamax RON 92 reference price (IDR/liter) */
  pertamaxPriceIdr: number;
  legalBasis: string;
  regionalNote: string;
}

export const ENERGY_BENCHMARKS = {
  plnHomeR2R3IdrPerKwh: 1699.53,
  plnSpkluIdrPerKwh: 2466,
  pertamaxJakartaIdrPerLiter: 15950,
  sourceNote:
    "PLN R-2/R-3 tariff adjustment (Rp1,699.53/kWh), PLN SPKLU energy rate (Rp2,466/kWh), and Pertamax RON 92 Jakarta benchmark (Rp15,950/L). Expired 2025 PMK 12/2025 PPN DTP (EV) and PPnBM DTP (hybrid) fiscal subsidies are intentionally excluded.",
} as const;

export const REGIONAL_TAX_PROFILES: RegionalTaxProfile[] = [
  {
    cityId: "jakarta",
    cityName: "Jakarta",
    provinceName: "DKI Jakarta",
    pkbBaseRate: 0.02,
    bbnkbBaseRate: 0.125,
    opsenRate: 0,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 15_950,
    legalBasis: "Perda DKI Jakarta No. 1 Tahun 2024 (No regency opsen)",
    regionalNote:
      "DKI Jakarta does not levy 66% opsen because it has no autonomous regencies. Pure BEVs pay 0% PKB and 0% BBNKB (saving Rp58.0M in Year 1 on a Rp400M NJKB).",
  },
  {
    cityId: "bandung",
    cityName: "Bandung",
    provinceName: "West Java",
    pkbBaseRate: 0.0112,
    bbnkbBaseRate: 0.08,
    opsenRate: 0.66,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 15_950,
    legalBasis: "Perda Jawa Barat No. 9/2023 + UU HKPD 66% Opsen",
    regionalNote:
      "Effective PKB is 1.859% (1.12% x 1.66) and illustrative harmonized BBNKB with 66% opsen is 13.28%. Pure BEVs remain 0% PKB/BBNKB under UU HKPD; 2027 provincial continuation remains subject to regional regulation.",
  },
  {
    cityId: "surabaya",
    cityName: "Surabaya",
    provinceName: "East Java",
    pkbBaseRate: 0.012,
    bbnkbBaseRate: 0.08,
    opsenRate: 0.66,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 15_950,
    legalBasis: "Perda Jawa Timur No. 8/2023 + UU HKPD 66% Opsen",
    regionalNote:
      "Effective PKB is 1.992% (1.20% x 1.66) with 66% regency/city opsen split at Samsat. Hybrids and petrol models pay full regional taxes while pure BEVs pay 0% PKB/BBNKB.",
  },
  {
    cityId: "semarang",
    cityName: "Semarang",
    provinceName: "Central Java",
    pkbBaseRate: 0.0105,
    bbnkbBaseRate: 0.08,
    opsenRate: 0.66,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 15_950,
    legalBasis: "Perda Jawa Tengah No. 12/2023 + UU HKPD 66% Opsen",
    regionalNote:
      "Effective PKB is 1.743% (1.05% x 1.66). Central Java enforces 0% PKB and 0% BBNKB for pure BEVs under UU HKPD; future regional adjustments remain subject to provincial Perda.",
  },
  {
    cityId: "yogyakarta",
    cityName: "Yogyakarta",
    provinceName: "DI Yogyakarta",
    pkbBaseRate: 0.009,
    bbnkbBaseRate: 0.08,
    opsenRate: 0.66,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 15_950,
    legalBasis: "Perda DIY No. 11/2023 + UU HKPD 66% Opsen",
    regionalNote:
      "Effective PKB is 1.494% (0.90% x 1.66). Even with DIY's lower base PKB, 5-year regional taxes on fossil hybrids exceed Rp56M compared to zero PKB/BBNKB on BEVs.",
  },
  {
    cityId: "makassar",
    cityName: "Makassar",
    provinceName: "South Sulawesi",
    pkbBaseRate: 0.0105,
    bbnkbBaseRate: 0.07,
    opsenRate: 0.66,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 16_250,
    legalBasis: "Perda Sulawesi Selatan No. 1/2024 + UU HKPD 66% Opsen",
    regionalNote:
      "South Sulawesi sets 7% base BBNKB plus 66% opsen (11.62% effective) and 1.05% base PKB plus 66% opsen (1.743% effective). Pertamax benchmark includes outer-Java zone adjustment.",
  },
];

export function getCityTaxProfile(cityId: string): RegionalTaxProfile {
  return REGIONAL_TAX_PROFILES.find((c) => c.cityId === cityId) ?? REGIONAL_TAX_PROFILES[0];
}
