import { REGIONAL_TAX_PROFILES, getCityTaxProfile } from "../src/data/regionalTaxes.ts";
import { TRADE_IN_CATALOG } from "../src/data/resaleAndBattery.ts";
import { getVehicleById } from "../src/data/vehicles.ts";
import { calculateHcfiInstallment } from "../src/lib/calculators/hcfi.ts";
import { calculateFleetComparison, calculateFiveYearTco, calculateRegionalTaxes } from "../src/lib/calculators/tco.ts";
import { calculateTradeInEstimate } from "../src/lib/calculators/tradeIn.ts";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Verification failed: ${message}`);
  }
}

// 1. Verify Jakarta EV first-year regional tax saving = Rp58,000,000 on Rp400M NJKB
const jakarta = getCityTaxProfile("jakarta");
const neira = getVehicleById("neira-ev");
const neiraJakartaTax = calculateRegionalTaxes(neira, jakarta);
assert(neiraJakartaTax.year1RegionalTaxIdr === 0, "NEIRA Jakarta Year-1 regional tax must be Rp0");

const hypotheticalIce400M = { ...neira, powertrain: "ICE" as const };
const iceJakartaTax = calculateRegionalTaxes(hypotheticalIce400M, jakarta);
assert(
  Math.round(iceJakartaTax.year1RegionalTaxIdr) === 58_000_000,
  `Expected Jakarta Year-1 ICE tax on Rp400M NJKB to be Rp58,000,000, got ${iceJakartaTax.year1RegionalTaxIdr}`
);

// 2. Verify 66% opsen applied outside Jakarta on ICE/HEV
const bandung = getCityTaxProfile("bandung");
const veloz = getVehicleById("veloz-hev");
const velozBandungTax = calculateRegionalTaxes(veloz, bandung);
assert(
  Math.abs(velozBandungTax.effectivePkbRate - 0.0112 * 1.66) < 1e-6,
  "Bandung effective PKB must include 66% opsen"
);
assert(velozBandungTax.bbnkbOpsenIdr > 0, "Bandung BBNKB opsen must be > 0 for HEV");

// 3. Verify 5-year TCO across all 6 cities runs cleanly and NEIRA beats Zenix Hybrid
for (const city of REGIONAL_TAX_PROFILES) {
  const neiraTco = calculateFiveYearTco({
    vehicle: neira,
    city,
    annualKm: 18_000,
    homeChargingShare: 0.8,
  });
  const zenixTco = calculateFiveYearTco({
    vehicle: getVehicleById("zenix-hev"),
    city,
    annualKm: 18_000,
    homeChargingShare: 0.8,
  });
  assert(
    neiraTco.fiveYearTotalCostIdr < zenixTco.fiveYearTotalCostIdr,
    `Expected NEIRA 5-yr TCO < Zenix Hybrid in ${city.cityName}`
  );
}

// 4. Verify Fleet B2G Perpres 46/2025 threshold (> Rp1B)
const fleet5 = calculateFleetComparison(neira, getVehicleById("stargazer-cartenz"), jakarta, 5, 120);
assert(fleet5.qualifiesForPerpres46Threshold, "5-unit NEIRA fleet (>Rp2B) must trigger Rp1B Perpres 46 note");
assert(fleet5.totalFiveYearSavingsIdr > 0, "High-mileage fleet NEIRA must yield positive 5-yr savings");

// 5. Verify HCFI installment
const hcfi = calculateHcfiInstallment({ otrPriceIdr: 418_000_000, downPaymentPercent: 25, tenorYears: 5 });
assert(hcfi.monthlyInstallmentIdr > 5_000_000 && hcfi.monthlyInstallmentIdr < 9_000_000, "HCFI monthly range sanity check");

// 6. Verify Trade-in range
const tradeIn = calculateTradeInEstimate({
  model: TRADE_IN_CATALOG[0],
  year: 2022,
  mileageKm: 55_000,
  condition: "good",
  fullDealerHistory: true,
});
assert(tradeIn.lowIdr < tradeIn.midpointIdr && tradeIn.midpointIdr < tradeIn.highIdr, "Trade-in band must be ordered");

console.log("ALL CALCULATOR VERIFICATIONS PASSED:", {
  jakartaEvYear1SavingOn400mNjkb: iceJakartaTax.year1RegionalTaxIdr,
  bandungVelozEffectivePkbPct: `${(velozBandungTax.effectivePkbRate * 100).toFixed(3)}%`,
  fleet5UnitsFiveYearSavingIdr: Math.round(fleet5.totalFiveYearSavingsIdr),
  neiraHcfiMonthlyIdr: Math.round(hcfi.monthlyInstallmentIdr),
  avanza2022TradeInBandIdr: [tradeIn.lowIdr, tradeIn.highIdr],
});
