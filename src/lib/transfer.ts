// Illustrative demo figures only — not real exchange rates or fees.
export const FEE_KES = 50;
export const RATE_SSP_PER_KES = 35;
export const RATE_USD_PER_KES = 0.0077;

export type Currency = "SSP" | "USD";

export function quote(amountKes: number, currency: Currency) {
  const amount = Number.isFinite(amountKes) && amountKes > 0 ? amountKes : 0;
  const rate = currency === "SSP" ? RATE_SSP_PER_KES : RATE_USD_PER_KES;
  return { amount, fee: amount > 0 ? FEE_KES : 0, total: amount > 0 ? amount + FEE_KES : 0, receives: amount * rate, rate };
}
