import type { Metadata } from "next";
import { IssuePageView } from "@/app/_views/issue-page-view";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: decodeURIComponent(id) };
}

export default async function IssuePage({ params, searchParams }: Props) {
  const { id } = await params;
  const { tab } = await searchParams;
  return <IssuePageView key={id} id={decodeURIComponent(id)} tab={typeof tab === "string" ? tab : undefined} />;
}
