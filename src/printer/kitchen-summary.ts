import { OrderItemWithExtras } from "../types/order";

export interface KitchenSummary {
  totalMeat: number;
  totalVeggieMeat: number;
  totalFries: number;
  extrasSummary: Record<string, number>;
  drinksSummary: Record<string, number>;
}

/**
 * Pure computation of the kitchen summary ("RESUMEN") printed at the bottom
 * of the ticket: patties, fries, drinks and extras totals.
 */
export function computeKitchenSummary(items: OrderItemWithExtras[]): KitchenSummary {
  let totalMeat = 0;
  let totalVeggieMeat = 0;
  let totalFries = 0;
  const extrasSummary: Record<string, number> = {};
  const drinksSummary: Record<string, number> = {};

  for (const item of items) {
    if (item.customizations) {
      try {
        const customData = JSON.parse(item.customizations);

        if (Array.isArray(customData)) {
          customData.forEach((slot: any) => {
            slot.burgers?.forEach((burger: any) => {
              const meatQty = (burger.meatCount ?? 1) * (burger.quantity ?? 1) * item.quantity;
              if (burger.isVeggie) {
                totalVeggieMeat += meatQty;
              } else {
                totalMeat += meatQty;
              }

              if (burger.friesQuantity !== undefined) {
                totalFries += burger.friesQuantity * (burger.quantity ?? 1) * item.quantity;
              }

              // Burger-owned extras (e.g. big fries added to a combo burger)
              burger.extras?.forEach((extra: any) => {
                const key = extra.name;
                const qty = (extra.quantity ?? 1) * (burger.quantity ?? 1) * item.quantity;
                extrasSummary[key] = (extrasSummary[key] ?? 0) + qty;
              });
            });

            // Combo drinks go to drinksSummary, every other slot item to extrasSummary
            const slotSelectedExtras = slot.selectedExtras ?? (slot.selectedExtra ? [slot.selectedExtra] : []);
            slotSelectedExtras.forEach((selected: any) => {
              if (slot.slotType === "drink") {
                drinksSummary[selected.name] = (drinksSummary[selected.name] ?? 0) + item.quantity;
              } else {
                extrasSummary[selected.name] = (extrasSummary[selected.name] ?? 0) + item.quantity;
              }
            });
          });
        } else {
          const meatQty = (customData.meatCount ?? 1) * item.quantity;
          if (customData.isVeggie) {
            totalVeggieMeat += meatQty;
          } else {
            totalMeat += meatQty;
          }

          if (customData.friesQuantity !== undefined) {
            // Always count the included fries: a "papas" extra is paid on top
            // of them (friesAdjustment 0 means the customer keeps the small fries).
            totalFries += customData.friesQuantity * item.quantity;
          }
        }
      } catch {}
    } else if (item.burger_id && !item.combo_id) {
      // Burger without customizations: assume regular
      totalMeat += item.quantity;
    }

    // Standalone side items (have extra_id)
    if (item.extra_id) {
      const key = item.burger_name;
      extrasSummary[key] = (extrasSummary[key] ?? 0) + item.quantity;

      // Plain standalone fries ("Papas fritas chicas"/"grandes") also count in
      // the "Papas" total. "Papas con ..." variants are a different product
      // that needs separate preparation and only show on their own line.
      const isPlainFries = /papas/i.test(key) && !/\bcon\b/i.test(key);
      if (isPlainFries) {
        totalFries += item.quantity;
      }
    }

    // Extras inside burgers - all go to the summary
    for (const extra of item.extras) {
      const key = extra.extra_name;
      extrasSummary[key] = (extrasSummary[key] ?? 0) + extra.quantity;
    }
  }

  return { totalMeat, totalVeggieMeat, totalFries, extrasSummary, drinksSummary };
}
