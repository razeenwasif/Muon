import type { Metadata } from "next";
import { IssueBoardView } from "@/app/_views/issue-board-view";

export const metadata: Metadata = { title: "Board" };

export default function BoardPage() {
  return <IssueBoardView />;
}
