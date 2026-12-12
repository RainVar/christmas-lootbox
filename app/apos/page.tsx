import type { Metadata } from "next";
import ExchangeLanding from "../exchange-landing";
import { aposExchangeName, exchangeGifts } from "../exchange-id";

export const metadata: Metadata = {
  title: aposExchangeName,
  icons: { icon: { url: exchangeGifts.apos, type: "image/svg+xml" } },
};

export default function AposPage() {
  return <ExchangeLanding exchange="apos" />;
}
