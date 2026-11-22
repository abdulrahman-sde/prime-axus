export const DISCOUNT_OPTIONS = [30, 50] as const;

/** Price after a percentage discount, rounded to cents. */
export function salePrice(price: number, discountPercent: number | null) {
  if (!discountPercent) return price;
  return Math.round(price * (100 - discountPercent)) / 100;
}
