import { Order } from "../types/order";

export type DiscountLabelInput = Pick<
  Order,
  "discount_type" | "discount_value" | "discount_percentage" | "discount_fixed"
>;

export interface DiscountLabelOptions {
  /** Prefix used when the label carries details, e.g. "Desc" or "Descuento". */
  prefix: string;
  /** Label used for fixed-amount-only discounts. */
  plainLabel: string;
  /** Currency formatter of the calling ticket, e.g. 1000 -> "$1.000". */
  formatAmount: (amount: number) => string;
}

// Postgres numeric columns may arrive as strings ("10.00"); null/undefined
// means the row predates the combined-discount migration.
function toNumber(value: number | string | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatDiscountLabel(
  order: DiscountLabelInput,
  { prefix, plainLabel, formatAmount }: DiscountLabelOptions
): string {
  const percentage = toNumber(order.discount_percentage);
  const fixed = toNumber(order.discount_fixed);

  if (percentage > 0 && fixed > 0) {
    return `${prefix} (${percentage}% + ${formatAmount(fixed)})`;
  }

  // Single-part and legacy rows: same label as before the combined discount.
  return order.discount_type === "percentage"
    ? `${prefix} (${order.discount_value}%)`
    : plainLabel;
}
