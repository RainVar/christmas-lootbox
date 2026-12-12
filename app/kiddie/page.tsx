import type { Metadata } from "next";
import ExchangeLanding from "../exchange-landing";
import { exchangeGifts, kiddieExchangeName } from "../exchange-id";

export const metadata: Metadata = {
  title: kiddieExchangeName,
  icons: { icon: { url: exchangeGifts.apos, type: "image/svg+xml" } },
};

export default function KiddiePage() {
  return <ExchangeLanding exchange="apos" />;
}
