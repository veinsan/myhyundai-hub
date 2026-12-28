import type { RegionalTaxProfile } from "../../data/regionalTaxes.ts";
import { ENERGY_BENCHMARKS } from "../../data/regionalTaxes.ts";
import type { VehicleSpec } from "../../data/vehicles.ts";

export interface TcoInput {
  vehicle: VehicleSpec;
  city: RegionalTaxProfile;
  annualKm: number;
  /** Fraction of EV charging done at home (0..1), remainder at SPKLU */
  homeChargingShare: number;
  years?: number;
}

export interface TaxBreakdown {
  bbnkbBaseIdr: number;
  bbnkbOpsenIdr: number;
  bbnkbTotalIdr: number;
  annualPkbBaseIdr: number;
  annualPkbOpsenIdr: number;
  annualPkbTotalIdr: number;
  fiveYearPkbTotalIdr: number;
  fiveYearSwdklljAndAdminIdr: number;
  fiveYearTotalTaxAndAdminIdr: number;
  year1RegionalTaxIdr: number;
  effectivePkbRate: number;
  effectiveBbnkbRate: number;
}

export interface TcoResult {
  vehicleId: string;
  vehicleName: string;
  powertrain: VehicleSpec["powertrain"];
  purchasePriceIdr: number;
  taxes: TaxBreakdown;
  fiveYearEnergyIdr: number;
  annualEnergyIdr: number;
  fiveYearMaintenanceIdr: number;
  fiveYearTotalCostIdr: number;
  costPerKmIdr: number;
  totalKm: number;
}

export interface FleetComparisonResult {
  fleetSize: number;
  dailyKmPerUnit: number;
  annualKmPerUnit: number;
  neiraTotalFleetFiveYearIdr: number;
  baselineTotalFleetFiveYearIdr: number;
  totalFiveYearSavingsIdr: number;
  neiraCostPerKmIdr: number;
  baselineCostPerKmIdr: number;
  estimatedPaybackYears: number | null;
  procurementValueIdr: number;
  qualifiesForPerpres46Threshold: boolean;
}

export function calculateRegionalTaxes(
  vehicle: VehicleSpec,
  city: RegionalTaxProfile,
  years = 5
): TaxBreakdown {
  const isEv = vehicle.powertrain === "EV";
  const njkb = vehicle.njkbEstimate;

  const bbnkbBaseIdr = isEv && city.evExemptBbnkb ? 0 : njkb * city.bbnkbBaseRate;
  const bbnkbOpsenIdr = bbnkbBaseIdr * city.opsenRate;
  const bbnkbTotalIdr = bbnkbBaseIdr + bbnkbOpsenIdr;

  const annualPkbBaseIdr = isEv && city.evExemptPkb ? 0 : njkb * city.pkbBaseRate;
  const annualPkbOpsenIdr = annualPkbBaseIdr * city.opsenRate;
  const annualPkbTotalIdr = annualPkbBaseIdr + annualPkbOpsenIdr;

  const fiveYearPkbTotalIdr = annualPkbTotalIdr * years;
  const fiveYearSwdklljAndAdminIdr =
    city.swdklljAnnualIdr * years + city.firstYearAdminIdr + city.annualAdminIdr * Math.max(0, years - 1);

  const fiveYearTotalTaxAndAdminIdr =
    bbnkbTotalIdr + fiveYearPkbTotalIdr + fiveYearSwdklljAndAdminIdr;

  return {
    bbnkbBaseIdr,
    bbnkbOpsenIdr,
    bbnkbTotalIdr,
    annualPkbBaseIdr,
    annualPkbOpsenIdr,
    annualPkbTotalIdr,
    fiveYearPkbTotalIdr,
    fiveYearSwdklljAndAdminIdr,
    fiveYearTotalTaxAndAdminIdr,
    year1RegionalTaxIdr: bbnkbTotalIdr + annualPkbTotalIdr,
    effectivePkbRate: isEv && city.evExemptPkb ? 0 : city.pkbBaseRate * (1 + city.opsenRate),
    effectiveBbnkbRate: isEv && city.evExemptBbnkb ? 0 : city.bbnkbBaseRate * (1 + city.opsenRate),
  };
}

export function calculateFiveYearTco(input: TcoInput): TcoResult {
  const years = input.years ?? 5;
  const { vehicle, city, annualKm, homeChargingShare } = input;
  const taxes = calculateRegionalTaxes(vehicle, city, years);

  const clampedHomeShare = Math.min(1, Math.max(0, homeChargingShare));
  const blendedKwhPrice =
    clampedHomeShare * ENERGY_BENCHMARKS.plnHomeR2R3IdrPerKwh +
    (1 - clampedHomeShare) * ENERGY_BENCHMARKS.plnSpkluIdrPerKwh;

  const annualEnergyIdr =
    vehicle.powertrain === "EV"
      ? (annualKm / vehicle.efficiencyKmPerUnit) * blendedKwhPrice
      : (annualKm / vehicle.efficiencyKmPerUnit) * city.pertamaxPriceIdr;

  const fiveYearEnergyIdr = annualEnergyIdr * years;
  const fiveYearMaintenanceIdr = (vehicle.fiveYearMaintenanceIdr / 5) * years;

  // Regional OTR adjustment: baseline vehicle.otrJakarta already includes Jakarta year-1 registration;
  // for non-Jakarta comparisons we keep ex-Jakarta OTR transparent and add explicit 5-year tax & admin delta.
  // To avoid double-counting BBNKB inside OTR while keeping the 5-year cash outlay crystal clear,
  // we compute: Base Ex-Tax Vehicle Price + 5-Year Regional Tax/Admin + 5-Year Energy + 5-Year Maintenance.
  const jakartaYear1Tax =
    vehicle.powertrain === "EV"
      ? 0
      : vehicle.njkbEstimate * (0.125 + 0.02);
  const baseExTaxPrice = Math.max(0, vehicle.otrJakarta - jakartaYear1Tax);
  const fiveYearTotalCostIdr =
    baseExTaxPrice +
    taxes.fiveYearTotalTaxAndAdminIdr +
    fiveYearEnergyIdr +
    fiveYearMaintenanceIdr;

  const totalKm = Math.max(1, annualKm * years);

  return {
    vehicleId: vehicle.id,
    vehicleName: vehicle.name,
    powertrain: vehicle.powertrain,
    purchasePriceIdr: baseExTaxPrice,
    taxes,
    fiveYearEnergyIdr,
    annualEnergyIdr,
    fiveYearMaintenanceIdr,
    fiveYearTotalCostIdr,
    costPerKmIdr: fiveYearTotalCostIdr / totalKm,
    totalKm,
  };
}

export function calculateFleetComparison(
  neira: VehicleSpec,
  baseline: VehicleSpec,
  city: RegionalTaxProfile,
  fleetSize: number,
  dailyKmPerUnit: number,
  homeChargingShare = 0.85
): FleetComparisonResult {
  const safeFleet = Math.max(1, Math.min(100, Math.round(fleetSize)));
  const annualKmPerUnit = Math.max(1000, dailyKmPerUnit * 300); // 300 operating days/year

  const neiraTco = calculateFiveYearTco({
    vehicle: neira,
    city,
    annualKm: annualKmPerUnit,
    homeChargingShare,
  });
  const baseTco = calculateFiveYearTco({
    vehicle: baseline,
    city,
    annualKm: annualKmPerUnit,
    homeChargingShare,
  });

  const upfrontDiff =
    neiraTco.purchasePriceIdr +
    neiraTco.taxes.bbnkbTotalIdr -
    (baseTco.purchasePriceIdr + baseTco.taxes.bbnkbTotalIdr);
  const annualOperatingSaving =
    baseTco.annualEnergyIdr +
    baseTco.taxes.annualPkbTotalIdr +
    baseTco.fiveYearMaintenanceIdr / 5 -
    (neiraTco.annualEnergyIdr +
      neiraTco.taxes.annualPkbTotalIdr +
      neiraTco.fiveYearMaintenanceIdr / 5);

  let estimatedPaybackYears: number | null = null;
  if (upfrontDiff <= 0) {
    estimatedPaybackYears = 0;
  } else if (annualOperatingSaving > 0) {
    estimatedPaybackYears = Number((upfrontDiff / annualOperatingSaving).toFixed(1));
  }

  const procurementValueIdr = neira.otrJakarta * safeFleet;

  return {
    fleetSize: safeFleet,
    dailyKmPerUnit,
    annualKmPerUnit,
    neiraTotalFleetFiveYearIdr: neiraTco.fiveYearTotalCostIdr * safeFleet,
    baselineTotalFleetFiveYearIdr: baseTco.fiveYearTotalCostIdr * safeFleet,
    totalFiveYearSavingsIdr:
      (baseTco.fiveYearTotalCostIdr - neiraTco.fiveYearTotalCostIdr) * safeFleet,
    neiraCostPerKmIdr: neiraTco.costPerKmIdr,
    baselineCostPerKmIdr: baseTco.costPerKmIdr,
    estimatedPaybackYears,
    procurementValueIdr,
    qualifiesForPerpres46Threshold: procurementValueIdr >= 1_000_000_000,
  };
}
