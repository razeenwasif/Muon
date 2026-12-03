import type { Metadata } from "next";
import { InboxView } from "@/app/_views/inbox-view";

export const metadata: Metadata = { title: "Needs you" };

export default function InboxPage() {
  return <InboxView />;
}
