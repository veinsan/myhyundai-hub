export interface HcfiInput {
  otrPriceIdr: number;
  downPaymentPercent: number; // e.g., 20 to 50
  tenorYears: number; // 1 to 5
  /** Illustrative annual flat interest rate (decimal, e.g., 0.045 = 4.5% flat/yr) */
  annualFlatRate?: number;
}

export interface HcfiResult {
  downPaymentIdr: number;
  principalLoanIdr: number;
  totalInterestIdr: number;
  totalRepaymentIdr: number;
  monthlyInstallmentIdr: number;
  tenorMonths: number;
  annualFlatRate: number;
}

/**
 * Pure illustrative Hyundai Capital Finance Indonesia (HCFI) retail installment calculator
 * using Indonesian auto-finance flat-rate convention.
 */
export function calculateHcfiInstallment(input: HcfiInput): HcfiResult {
  const dpFraction = Math.min(0.6, Math.max(0.15, input.downPaymentPercent / 100));
  const years = Math.min(5, Math.max(1, Math.round(input.tenorYears)));
  // Typical illustrative promo flat rate tiers by tenor
  const defaultFlatByTenor: Record<number, number> = {
    1: 0.032,
    2: 0.037,
    3: 0.041,
    4: 0.046,
    5: 0.051,
  };
  const annualFlatRate = input.annualFlatRate ?? defaultFlatByTenor[years] ?? 0.046;

  const downPaymentIdr = input.otrPriceIdr * dpFraction;
  const principalLoanIdr = Math.max(0, input.otrPriceIdr - downPaymentIdr);
  const totalInterestIdr = principalLoanIdr * annualFlatRate * years;
  const totalRepaymentIdr = principalLoanIdr + totalInterestIdr;
  const tenorMonths = years * 12;

  return {
    downPaymentIdr,
    principalLoanIdr,
    totalInterestIdr,
    totalRepaymentIdr,
    monthlyInstallmentIdr: totalRepaymentIdr / tenorMonths,
    tenorMonths,
    annualFlatRate,
  };
}
