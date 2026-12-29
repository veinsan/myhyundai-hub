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
    "Acuan tarif listrik PLN R-2/R-3 (Rp1.699,53/kWh), tarif energi SPKLU PLN (Rp2.466/kWh), dan harga Pertamax RON 92 Jakarta (Rp15.950/L). Insentif fiskal PPN DTP (EV) dan PPnBM DTP (hybrid) PMK 12/2025 yang telah berakhir sengaja tidak dimasukkan.",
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
    legalBasis: "Perda DKI Jakarta No. 1 Tahun 2024 (Tanpa Opsen Kabupaten/Kota)",
    regionalNote:
      "DKI Jakarta tidak memungut opsen 66% karena berstatus provinsi satu tingkat. Mobil listrik murni (BEV) dikenakan 0% PKB dan 0% BBNKB (hemat Rp58,0 juta pada Tahun 1 untuk NJKB Rp400 juta).",
  },
  {
    cityId: "bandung",
    cityName: "Bandung",
    provinceName: "Jawa Barat",
    pkbBaseRate: 0.0112,
    bbnkbBaseRate: 0.08,
    opsenRate: 0.66,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 15_950,
    legalBasis: "Perda Jawa Barat No. 9/2023 + Opsen 66% UU HKPD",
    regionalNote:
      "Tarif PKB efektif menjadi 1,859% (1,12% x 1,66) dan ilustrasi BBNKB efektif beserta opsen 66% mencapai 13,28%. BEV tetap 0% PKB dan BBNKB sesuai UU HKPD, sedangkan kelanjutan 2027 mengikuti Perda provinsi.",
  },
  {
    cityId: "surabaya",
    cityName: "Surabaya",
    provinceName: "Jawa Timur",
    pkbBaseRate: 0.012,
    bbnkbBaseRate: 0.08,
    opsenRate: 0.66,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 15_950,
    legalBasis: "Perda Jawa Timur No. 8/2023 + Opsen 66% UU HKPD",
    regionalNote:
      "Tarif PKB efektif sebesar 1,992% (1,20% x 1,66) dengan pembagian opsen kabupaten/kota 66% langsung di Samsat. Mobil hybrid dan bensin membayar pajak daerah penuh, sedangkan BEV tetap 0% PKB dan BBNKB.",
  },
  {
    cityId: "semarang",
    cityName: "Semarang",
    provinceName: "Jawa Tengah",
    pkbBaseRate: 0.0105,
    bbnkbBaseRate: 0.08,
    opsenRate: 0.66,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 15_950,
    legalBasis: "Perda Jawa Tengah No. 12/2023 + Opsen 66% UU HKPD",
    regionalNote:
      "Tarif PKB efektif sebesar 1,743% (1,05% x 1,66). Jawa Tengah memberlakukan 0% PKB dan 0% BBNKB untuk BEV berdasarkan UU HKPD; penyesuaian tahun berikutnya mengikuti Perda daerah.",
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
    legalBasis: "Perda DIY No. 11/2023 + Opsen 66% UU HKPD",
    regionalNote:
      "Tarif PKB efektif sebesar 1,494% (0,90% x 1,66). Meski tarif dasar PKB DIY lebih rendah, total pajak daerah 5 tahun mobil hybrid tetap melampaui Rp56 juta dibandingkan 0% PKB/BBNKB pada BEV.",
  },
  {
    cityId: "makassar",
    cityName: "Makassar",
    provinceName: "Sulawesi Selatan",
    pkbBaseRate: 0.0105,
    bbnkbBaseRate: 0.07,
    opsenRate: 0.66,
    evExemptPkb: true,
    evExemptBbnkb: true,
    swdklljAnnualIdr: 143_000,
    firstYearAdminIdr: 675_000,
    annualAdminIdr: 50_000,
    pertamaxPriceIdr: 16_250,
    legalBasis: "Perda Sulawesi Selatan No. 1/2024 + Opsen 66% UU HKPD",
    regionalNote:
      "Sulawesi Selatan menerapkan BBNKB dasar 7% ditambah opsen 66% (efektif 11,62%) dan PKB dasar 1,05% ditambah opsen 66% (efektif 1,743%). Acuan Pertamax sudah memuat penyesuaian zona luar Jawa.",
  },
];

export function getCityTaxProfile(cityId: string): RegionalTaxProfile {
  return REGIONAL_TAX_PROFILES.find((c) => c.cityId === cityId) ?? REGIONAL_TAX_PROFILES[0];
}
