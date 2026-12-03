"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlanIcon } from "@/app/_components/icons";
import { Crumbs, EmptyState, PageHeader, Pill, ProjectTile, buttonClass } from "@/app/_components/ui";
import { baryonActions, planForIssue, useBaryon } from "@/app/_data/baryon-store";
import { useKeymap } from "@/app/_hooks/use-hotkeys";

export function PlansListView() {
  const { plans } = useBaryon();
  return (
    <>
      <PageHeader>
        <PlanIcon className="text-ink-2" />
        <h1 className="text-[13px] font-semibold">Plans</h1>
      </PageHeader>
      <div className="flex-1 overflow-y-auto">
        {plans.length === 0 ? (
          <EmptyState title="No plans waiting">When a Plan first session splits a big issue, its plan shows here.</EmptyState>
        ) : (
          plans.map((plan) => (
            <Link key={plan.issueId} href={`/plans/${plan.issueId}`} className="flex h-12 items-center gap-3 border-b border-line-soft px-6 hover:bg-hover">
              <span className="w-16 text-xs text-faint">{plan.issueId}</span>
              <span className="flex-1 truncate font-medium text-ink">{plan.issueTitle}</span>
              <span className="text-xs text-faint">{plan.waves.reduce((n, w) => n + w.items.length, 0)} sub-issues · {plan.waves.length} waves</span>
              <Pill tone="warn" dot>Waiting for you</Pill>
            </Link>
          ))
        )}
      </div>
    </>
  );
}

export function PlanView({ issueId }: { issueId: string }) {
  const router = useRouter();
  const baryon = useBaryon();
  const plan = planForIssue(baryon, issueId);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const approve = () => {
    if (!plan) return;
    baryonActions.approvePlan(plan.issueId);
    router.push(`/issues/${plan.issueId}`);
  };

  useKeymap({ Escape: () => router.push("/plans") });

  if (!plan) {
    return (
      <EmptyState title="No plan waiting for this issue">
        <Link href={`/issues/${issueId}`} className="text-muted hover:text-ink">Open {issueId}</Link>
      </EmptyState>
    );
  }

  const total = plan.waves.reduce((n, w) => n + w.items.length, 0);
  const projectId = plan.issueId.split("-")[0];

  return (
    <>
      <PageHeader>
        <Crumbs items={[{ label: <><ProjectTile projectId={projectId} />{plan.issueId}</>, href: `/issues/${plan.issueId}` }, { label: "Plan" }]} />
        <span className="flex-1" />
        <Pill tone="warn" dot>Waiting for your approval</Pill>
      </PageHeader>

      <div
        className="min-h-0 flex-1 overflow-auto px-7 pt-[22px]"
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) approve();
        }}
      >
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h1 className="text-xl font-semibold tracking-[-0.015em]">{plan.issueTitle}</h1>
          <span className="text-xs text-faint">{plan.readNote} · Plan first · {plan.model}</span>
        </div>
        <p className="mt-2.5 max-w-[820px] leading-relaxed text-soft">{plan.summary}</p>

        <div className="mt-[22px] grid min-w-[860px] gap-3.5" style={{ gridTemplateColumns: `repeat(${plan.waves.length}, minmax(0, 1fr))` }}>
          {plan.waves.map((wave, index) => (
            <section key={wave.name} className="flex flex-col gap-2.5">
              <h2 className="flex h-[26px] items-center gap-2 text-xs font-medium text-faint">
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line-strong text-[11px] text-ink-2">{index + 1}</span>
                {wave.name}
              </h2>
              {wave.items.map((item) => (
                <article key={item.id} className="flex flex-col gap-2 rounded-[10px] border border-transparent bg-surface px-3.5 py-3">
                  <span className="flex items-center gap-2">
                    <span className="flex-1 text-xs text-faint">{item.id}</span>
                    <span className={`text-xs font-medium ${item.owner === "baryon" ? "text-info-ink" : "text-violet-ink"}`}>
                      {item.owner === "baryon" ? "Baryon" : item.owner}
                    </span>
                  </span>
                  <span className="font-medium leading-snug text-ink">{item.title}</span>
                  <span className="text-xs leading-snug text-faint">{item.detail}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {[item.mode, item.size, ...(item.needs.length ? [`needs ${item.needs.join(", ")}`] : [])].map((tag) => (
                      <span key={tag} className="h-5 rounded-full border border-line-strong px-2 text-[11px] leading-5 text-muted">{tag}</span>
                    ))}
                  </span>
                </article>
              ))}
            </section>
          ))}
        </div>

        {plan.questions.map((question) => (
          <section key={question.id} aria-label="Question from Baryon" className="mb-6 mt-[22px] flex max-w-[820px] flex-col gap-2.5 rounded-[10px] border border-transparent px-4 py-3.5">
            <span className="text-xs text-faint">A question before it starts</span>
            <label htmlFor={question.id} className="font-medium text-ink">{question.text}</label>
            <input
              id={question.id}
              value={answers[question.id] ?? question.suggested ?? ""}
              onChange={(event) => setAnswers((prev) => ({ ...prev, [question.id]: event.target.value }))}
              className="h-[34px] rounded-lg bg-surface px-3 text-ink focus:outline-none"
            />
          </section>
        ))}
      </div>

      <footer className="flex shrink-0 flex-wrap items-center gap-2.5 border-t border-line px-4 py-3 pl-7">
        <span className="flex-1 text-xs text-faint">
          Approving creates {total} sub-issues of {plan.issueId} and starts wave 1 in Baryon.
        </span>
        <button type="button" onClick={() => { baryonActions.rejectPlan(plan.issueId); router.push("/plans"); }} className={buttonClass("ghost", "md")}>Reject</button>
        <Link href={`/issues/${plan.issueId}?tab=session`} className={buttonClass("outline", "md")}>Ask for changes</Link>
        <button type="button" onClick={approve} className={buttonClass("primary", "md")}>
          Approve plan <span className="text-[11px] text-[#4a4d54]">⌘↵</span>
        </button>
      </footer>
    </>
  );
}
