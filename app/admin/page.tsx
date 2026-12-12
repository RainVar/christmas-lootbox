import type { Metadata } from "next";
import Dashboard from "./dashboard";

export const metadata: Metadata = {
  title: "Organizer | Manito Manita",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <Dashboard exchange="main" />;
}
