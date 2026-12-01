export type GiftBudget = { min: number };

function isPositivePesoAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export function isGiftBudget(value: unknown): value is GiftBudget {
  return Boolean(value && typeof value === "object" && "min" in value && isPositivePesoAmount(value.min));
}

export function parseGiftBudgetInput(minInput: string): GiftBudget | null {
  const minText = minInput.trim();
  if (!minText) return null;
  const min = Number(minText);
  if (!/^\d+$/.test(minText) || !isPositivePesoAmount(min)) {
    throw new Error("Enter a minimum in positive whole pesos, or leave it blank.");
  }
  return { min };
}

const pesoAmount = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

export function formatGiftBudget({ min }: GiftBudget) {
  return pesoAmount.format(min);
}
