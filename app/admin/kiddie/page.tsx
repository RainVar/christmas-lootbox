import type { Metadata } from "next";
import Dashboard from "../dashboard";
import { exchangeGifts } from "../../exchange-id";

export const metadata: Metadata = {
  title: "Kiddie Organizer | Manito Manita",
  icons: { icon: { url: exchangeGifts.apos, type: "image/svg+xml" } },
  robots: { index: false, follow: false },
};

export default function KiddieAdminPage() {
  return <Dashboard exchange="apos" />;
}
