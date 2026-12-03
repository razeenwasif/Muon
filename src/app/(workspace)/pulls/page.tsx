import type { Metadata } from "next";
import { PullsListView } from "@/app/_views/pull-request-view";

export const metadata: Metadata = { title: "Pull requests" };

export default function PullsPage() {
  return <PullsListView />;
}
