import type { Metadata } from "next";
import Dashboard from "../dashboard";

export const metadata: Metadata = {
  title: "Apos Organizer | Manito Manita",
  robots: { index: false, follow: false },
};

export default function AposAdminPage() {
  return <Dashboard exchange="apos" />;
}
