export type GiftBudget = { min: number; max: number };

function isPositivePesoAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export function isGiftBudget(value: unknown): value is GiftBudget {
  return Boolean(value && typeof value === "object" && "min" in value && "max" in value &&
    isPositivePesoAmount(value.min) && isPositivePesoAmount(value.max) && value.min <= value.max);
}

export function parseGiftBudgetInputs(minInput: string, maxInput: string): GiftBudget | null {
  const minText = minInput.trim();
  const maxText = maxInput.trim();
  if (!minText && !maxText) return null;
  if (!minText || !maxText) throw new Error("Enter both amounts, or leave both blank.");

  const min = Number(minText);
  const max = Number(maxText);
  if (!/^\d+$/.test(minText) || !/^\d+$/.test(maxText) || !isPositivePesoAmount(min) || !isPositivePesoAmount(max)) {
    throw new Error("Enter positive whole pesos for both amounts.");
  }
  if (min > max) throw new Error("The minimum can’t be higher than the maximum.");
  return { min, max };
}

const pesoAmount = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

export function formatGiftBudget({ min, max }: GiftBudget) {
  return min === max ? pesoAmount.format(min) : `${pesoAmount.format(min)}–${pesoAmount.format(max)}`;
}
