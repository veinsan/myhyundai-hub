import type { TradeInModelEntry } from "../../data/resaleAndBattery";

export type VehicleConditionTier = "excellent" | "good" | "fair";

export interface TradeInInput {
  model: TradeInModelEntry;
  year: number;
  mileageKm: number;
  condition: VehicleConditionTier;
  fullDealerHistory: boolean;
  targetNeiraOtrIdr?: number;
}

export interface TradeInEstimate {
  lowIdr: number;
  midpointIdr: number;
  highIdr: number;
  estimatedNetAfterNeiraLowIdr: number;
  estimatedNetAfterNeiraHighIdr: number;
  adjustmentsSummary: string[];
}

const REFERENCE_YEAR = 2026;

export function calculateTradeInEstimate(input: TradeInInput): TradeInEstimate {
  const ageYears = Math.max(0, Math.min(12, REFERENCE_YEAR - input.year));
  const ageFactor = Math.pow(input.model.annualRetentionFactor, ageYears);

  // Expected benchmark mileage: 15,000 km/year
  const expectedKm = Math.max(10_000, ageYears * 15_000);
  const excessKm = input.mileageKm - expectedKm;
  // Every 10,000 km above expected trims ~1.2%, capped between -14% and +3%
  const mileageAdjustment = Math.max(-0.14, Math.min(0.03, -(excessKm / 10_000) * 0.012));

  const conditionFactor: Record<VehicleConditionTier, number> = {
    excellent: 1.03,
    good: 1.0,
    fair: 0.91,
  };

  const serviceBonus = input.fullDealerHistory ? 1.025 : 0.975;

  const rawMidpoint =
    input.model.referenceBaseIdr *
    ageFactor *
    (1 + mileageAdjustment) *
    conditionFactor[input.condition] *
    serviceBonus;

  // Round to nearest Rp500,000 for clean indicative band
  const midpointIdr = Math.max(45_000_000, Math.round(rawMidpoint / 500_000) * 500_000);
  const lowIdr = Math.round((midpointIdr * 0.94) / 500_000) * 500_000;
  const highIdr = Math.round((midpointIdr * 1.06) / 500_000) * 500_000;

  const targetOtr = input.targetNeiraOtrIdr ?? 418_000_000;
  const adjustmentsSummary: string[] = [
    `Faktor penyusutan usia ${ageYears} tahun (retensi ${(ageFactor * 100).toFixed(0)}%)`,
    `Penyesuaian jarak tempuh ${input.mileageKm.toLocaleString("id-ID")} km (${mileageAdjustment >= 0 ? "+" : ""}${(mileageAdjustment * 100).toFixed(1).replace(".", ",")}%)`,
    input.fullDealerHistory
      ? "Bonus +2,5% karena riwayat servis bengkel resmi lengkap"
      : "Penyesuaian -2,5% karena riwayat servis resmi belum lengkap",
  ];

  return {
    lowIdr,
    midpointIdr,
    highIdr,
    estimatedNetAfterNeiraLowIdr: Math.max(0, targetOtr - highIdr),
    estimatedNetAfterNeiraHighIdr: Math.max(0, targetOtr - lowIdr),
    adjustmentsSummary,
  };
}
