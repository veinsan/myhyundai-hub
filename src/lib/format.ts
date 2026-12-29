export function formatIdr(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat("id-ID").format(abs);
  return rounded < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

export function formatIdrMillions(amount: number, decimals = 1): string {
  const millions = amount / 1_000_000;
  const formatted = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(millions);
  return `Rp${formatted} jt`;
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercent(rateDecimal: number, decimals = 2): string {
  return `${(rateDecimal * 100).toFixed(decimals).replace(".", ",")}%`;
}
