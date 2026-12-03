import type { Metadata } from "next";
import { PlanView } from "@/app/_views/plan-view";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Plan for ${decodeURIComponent(id)}` };
}

export default async function PlanPage({ params }: Props) {
  const { id } = await params;
  return <PlanView issueId={decodeURIComponent(id)} />;
}
