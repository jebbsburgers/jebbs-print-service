import { describe, it, expect } from "vitest";
import { formatDiscountLabel, DiscountLabelInput } from "./discount-label";

const currency = (amount: number) => `$${amount.toLocaleString("es-AR")}`;
const thermal = { prefix: "Desc", plainLabel: "Descuento", formatAmount: currency };
const formatter = { prefix: "Descuento", plainLabel: "Descuento", formatAmount: currency };

function order(overrides: Partial<DiscountLabelInput>): DiscountLabelInput {
  return {
    discount_type: "none",
    discount_value: 0,
    ...overrides,
  };
}

describe("formatDiscountLabel", () => {
  it("shows both parts when percentage and fixed are positive", () => {
    const o = order({
      discount_type: "amount",
      discount_value: 2500,
      discount_percentage: 10,
      discount_fixed: 1000,
    });
    expect(formatDiscountLabel(o, thermal)).toBe("Desc (10% + $1.000)");
    expect(formatDiscountLabel(o, formatter)).toBe("Descuento (10% + $1.000)");
  });

  it("parses Postgres numeric strings for the combined case", () => {
    const o = order({
      discount_type: "amount",
      discount_value: 2500,
      discount_percentage: "10.00" as unknown as number,
      discount_fixed: "1000.00" as unknown as number,
    });
    expect(formatDiscountLabel(o, thermal)).toBe("Desc (10% + $1.000)");
  });

  it("keeps decimal percentages", () => {
    const o = order({
      discount_type: "amount",
      discount_value: 2500,
      discount_percentage: "12.50" as unknown as number,
      discount_fixed: 1500,
    });
    expect(formatDiscountLabel(o, formatter)).toBe("Descuento (12.5% + $1.500)");
  });

  it("keeps legacy behavior for percentage only", () => {
    const o = order({
      discount_type: "percentage",
      discount_value: 15,
      discount_percentage: 15,
      discount_fixed: 0,
    });
    expect(formatDiscountLabel(o, thermal)).toBe("Desc (15%)");
    expect(formatDiscountLabel(o, formatter)).toBe("Descuento (15%)");
  });

  it("keeps legacy behavior for fixed only", () => {
    const o = order({
      discount_type: "amount",
      discount_value: 1000,
      discount_percentage: 0,
      discount_fixed: 1000,
    });
    expect(formatDiscountLabel(o, thermal)).toBe("Descuento");
    expect(formatDiscountLabel(o, formatter)).toBe("Descuento");
  });

  it("falls back to legacy columns when new columns are missing", () => {
    expect(
      formatDiscountLabel(order({ discount_type: "percentage", discount_value: 20 }), thermal)
    ).toBe("Desc (20%)");
    expect(
      formatDiscountLabel(order({ discount_type: "amount", discount_value: 500 }), formatter)
    ).toBe("Descuento");
  });

  it("falls back to legacy columns when new columns are null", () => {
    const o = order({
      discount_type: "percentage",
      discount_value: 10,
      discount_percentage: null,
      discount_fixed: null,
    });
    expect(formatDiscountLabel(o, formatter)).toBe("Descuento (10%)");
  });
});
