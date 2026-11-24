import { describe, it, expect } from "vitest";
import { computeKitchenSummary } from "./kitchen-summary";
import { OrderItemExtra, OrderItemWithExtras } from "../types/order";

function makeExtra(name: string, unitPrice: number, quantity = 1): OrderItemExtra {
  return {
    id: "oie-" + name,
    order_item_id: "item",
    extra_id: "extra-" + name,
    extra_name: name,
    quantity,
    unit_price: unitPrice,
    subtotal: unitPrice * quantity,
    created_at: "2025-01-01T00:00:00Z",
  };
}

function makeItem(overrides: Partial<OrderItemWithExtras>): OrderItemWithExtras {
  return {
    id: "item",
    order_id: "order",
    burger_id: null,
    combo_id: null,
    extra_id: null,
    burger_name: "Item",
    quantity: 1,
    unit_price: 0,
    subtotal: 0,
    customizations: null,
    created_at: "2025-01-01T00:00:00Z",
    extras: [],
    ...overrides,
  };
}

describe("computeKitchenSummary", () => {
  it("order #327: counts included small fries when a standalone burger also has a big-fries extra", () => {
    const combo = makeItem({
      id: "a",
      combo_id: "combo-1",
      burger_name: "Combo Simple",
      customizations: JSON.stringify([
        {
          slotId: "s1",
          slotType: "burger",
          burgers: [
            {
              burgerId: "b1",
              name: "Simple queso",
              meatCount: 1,
              isVeggie: false,
              friesQuantity: 1,
              friesAdjustment: 0,
              quantity: 1,
              removedIngredients: [],
              extras: [],
            },
          ],
          selectedExtras: [],
        },
        {
          slotId: "s2",
          slotType: "drink",
          burgers: [],
          selectedExtras: [{ id: "d1", name: "coca 600ml", price: 2500 }],
        },
        {
          slotId: "s3",
          slotType: "side",
          burgers: [],
          selectedExtras: [{ id: "x1", name: "Papas grandes con cheddar y bacon", price: 10500 }],
        },
      ]),
    });

    const triple = makeItem({
      id: "b",
      burger_id: "burger-triple",
      burger_name: "Triple Jebbs",
      customizations: JSON.stringify({
        meatCount: 3,
        isVeggie: false,
        friesQuantity: 1,
        friesAdjustment: 0,
        removedIngredients: [],
        extras: [{ id: "e1", name: "Papas con bacon y cheddar grandes", quantity: 1, price: 12500 }],
      }),
      extras: [makeExtra("Papas con bacon y cheddar grandes", 12500)],
    });

    const summary = computeKitchenSummary([combo, triple]);

    expect(summary.totalMeat).toBe(4);
    expect(summary.totalFries).toBe(2);
    expect(summary.drinksSummary).toEqual({ "coca 600ml": 1 });
    expect(summary.extrasSummary).toEqual({
      "Papas grandes con cheddar y bacon": 1,
      "Papas con bacon y cheddar grandes": 1,
    });
  });

  it("counts friesQuantity for a standalone burger without a papas extra", () => {
    const burger = makeItem({
      burger_id: "b",
      quantity: 2,
      customizations: JSON.stringify({ meatCount: 1, friesQuantity: 1, extras: [] }),
    });

    expect(computeKitchenSummary([burger]).totalFries).toBe(2);
  });

  it("counts 0 fries when friesQuantity is 0", () => {
    const burger = makeItem({
      burger_id: "b",
      customizations: JSON.stringify({ meatCount: 1, friesQuantity: 0, extras: [] }),
    });

    expect(computeKitchenSummary([burger]).totalFries).toBe(0);
  });

  it("adds plain standalone fries to totalFries but not 'con' variants", () => {
    const plain = makeItem({ extra_id: "x1", burger_name: "Papas fritas chicas", quantity: 2 });
    const withCheddar = makeItem({ extra_id: "x2", burger_name: "Papas con cheddar", quantity: 3 });

    const summary = computeKitchenSummary([plain, withCheddar]);

    expect(summary.totalFries).toBe(2);
    expect(summary.extrasSummary).toEqual({
      "Papas fritas chicas": 2,
      "Papas con cheddar": 3,
    });
  });
});
