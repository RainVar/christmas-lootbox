"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ExchangeId } from "./exchange-id";

const ExchangeContext = createContext<ExchangeId | null>(null);

export function ExchangeProvider({ exchange, children }: { exchange: ExchangeId; children: ReactNode }) {
  return <ExchangeContext.Provider value={exchange}>{children}</ExchangeContext.Provider>;
}

export function useExchangeId() {
  const exchange = useContext(ExchangeContext);
  if (!exchange) throw new Error("Missing exchange context.");
  return exchange;
}
