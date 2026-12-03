import type { Metadata } from "next";
import { RunsView } from "@/app/_views/pull-request-view";

export const metadata: Metadata = { title: "Runs" };

export default function RunsPage() {
  return <RunsView />;
}
