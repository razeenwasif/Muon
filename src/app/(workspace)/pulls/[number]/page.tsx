import type { Metadata } from "next";
import { PullRequestView } from "@/app/_views/pull-request-view";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  return { title: `Pull request #${number}` };
}

export default async function PullRequestPage({ params }: Props) {
  const { number } = await params;
  return <PullRequestView number={Number(number)} />;
}
