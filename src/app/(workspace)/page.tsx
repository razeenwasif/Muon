import type { Metadata } from "next";
import { IssueListView } from "@/app/_views/issue-list-view";

export const metadata: Metadata = { title: "Issues" };

export default function IssuesPage() {
  return <IssueListView />;
}
