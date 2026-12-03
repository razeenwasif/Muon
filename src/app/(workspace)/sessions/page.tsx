import type { Metadata } from "next";
import { SessionsView } from "@/app/_views/sessions-view";

export const metadata: Metadata = { title: "Baryon sessions" };

export default function SessionsPage() {
  return <SessionsView />;
}
