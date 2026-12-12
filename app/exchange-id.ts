export const exchangeIds = ["main", "apos"] as const;
export type ExchangeId = (typeof exchangeIds)[number];
export const kiddieExchangeLabel = "Kiddie";
export const kiddieExchangeName = `${kiddieExchangeLabel} Manito Manita`;
export const exchangeGifts = { main: "/gift.png", apos: "/gift-apos.svg" } as const;

export function isExchangeId(value: unknown): value is ExchangeId {
  return value === "main" || value === "apos";
}

export function exchangePage(exchange: ExchangeId) {
  return exchange === "apos" ? "/kiddie" : "/";
}

export function organizerPage(exchange: ExchangeId) {
  return exchange === "apos" ? "/admin/kiddie" : "/admin";
}

export function exchangeApi(path: string, exchange: ExchangeId, query = new URLSearchParams()) {
  if (exchange === "apos") query.set("exchange", exchange);
  const search = query.toString();
  return search ? `${path}?${search}` : path;
}
