import type { Metadata } from "next";
import { PlansListView } from "@/app/_views/plan-view";

export const metadata: Metadata = { title: "Plans" };

export default function PlansPage() {
  return <PlansListView />;
}
