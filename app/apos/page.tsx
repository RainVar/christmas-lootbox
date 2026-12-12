import type { Metadata } from "next";
import ExchangeLanding from "../exchange-landing";

export const metadata: Metadata = { title: "Apos Manito Manita" };

export default function AposPage() {
  return <ExchangeLanding exchange="apos" />;
}
