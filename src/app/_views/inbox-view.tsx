"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatRelative } from "@/app/_components/issue-options";
import { ApprovalCard, useCountdown } from "@/app/_components/session-panel";
import { Button, EmptyState, Pill, buttonClass, cx, toneDot, type Tone } from "@/app/_components/ui";
import { baryonActions, needsYou, useBaryon } from "@/app/_data/baryon-store";
import { useKeymap } from "@/app/_hooks/use-hotkeys";
import type { AgentApproval, NeedsYouItem } from "@/lib/baryon-types";

const KIND: Record<NeedsYouItem["kind"], { label: string; tone: Tone; group: "Baryon" | "Neutrino" }> = {
  approval: { label: "Approval", tone: "warn", group: "Baryon" },
  plan: { label: "Plan to approve", tone: "warn", group: "Baryon" },
  review: { label: "Ready for review", tone: "violet", group: "Baryon" },
  merge: { label: "Ready to merge", tone: "ok", group: "Neutrino" },
  run_failed: { label: "Run failed", tone: "danger", group: "Neutrino" },
};

const refOf = (item: NeedsYouItem) =>
  item.kind === "approval" ? item.approval.issueId : item.kind === "merge" ? `PR #${item.prNumber}` : item.kind === "run_failed" ? `Run #${item.runId}` : item.issueId;

const titleOf = (item: NeedsYouItem) => (item.kind === "approval" ? item.approval.title : item.title);

function Countdown({ approval }: { approval: AgentApproval }) {
  const { label } = useCountdown(approval.expiresAt);
  return <span className="text-xs font-medium text-warn-ink">{label} left</span>;
}

export function InboxView() {
  const router = useRouter();
  const baryon = useBaryon();
  const items = needsYou(baryon);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedIndex = Math.max(0, items.findIndex((item) => item.id === selectedId));
  const selected = items[selectedIndex];

  const move = (delta: number) => {
    const next = items[Math.min(items.length - 1, Math.max(0, selectedIndex + delta))];
    if (next) setSelectedId(next.id);
  };

  const done = (item: NeedsYouItem | undefined) => {
    if (!item) return;
    if (item.kind === "review") baryonActions.markReviewed(item.issueId);
    else if (item.kind === "run_failed") baryonActions.dismissInboxItem(item.id);
    else if (item.kind === "approval") baryonActions.answerApproval(item.approval.id, "deny");
  };

  useKeymap({
    j: () => move(1),
    ArrowDown: () => move(1),
    k: () => move(-1),
    ArrowUp: () => move(-1),
    a: () => selected?.kind === "approval" && baryonActions.answerApproval(selected.approval.id, "allow"),
    d: () => selected?.kind === "approval" && baryonActions.answerApproval(selected.approval.id, "deny"),
    e: () => done(selected),
    Enter: () => {
      if (!selected) return;
      if (selected.kind === "plan") router.push(`/plans/${selected.issueId}`);
      else if (selected.kind === "merge") router.push(`/pulls/${selected.prNumber}`);
      else router.push(`/issues/${selected.kind === "approval" ? selected.approval.issueId : selected.issueId}`);
    },
  });

  const groups = (["Baryon", "Neutrino"] as const)
    .map((group) => ({ group, items: items.filter((item) => KIND[item.kind].group === group) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="flex min-h-0 flex-1 flex-wrap overflow-hidden">
      <section aria-label="Items" className="flex h-full min-w-0 max-w-full flex-[1_1_380px] flex-col border-r border-line">
        <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-3 pl-5">
          <h1 className="flex-1 text-[13px] font-semibold">Needs you</h1>
          <span className="text-xs text-faint">{items.length}</span>
        </header>
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 && <EmptyState title="Nothing needs you">Approvals, plans, reviews and merges show up here.</EmptyState>}
          {groups.map((g) => (
            <div key={g.group}>
              <h2 className="px-5 pb-1.5 pt-3.5 text-xs font-medium text-faint">From {g.group}</h2>
              {g.items.map((item) => {
                const isSelected = selected?.id === item.id;
                const meta = KIND[item.kind];
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={cx(
                      "flex w-full cursor-pointer items-start gap-3 border-l-2 py-2.5 pl-5 pr-4 text-left",
                      isSelected ? "bg-[#0f0f10]" : "border-transparent hover:bg-hover"
                    )}
                    style={isSelected ? { borderColor: toneDot(meta.tone) } : undefined}
                  >
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: toneDot(meta.tone) }} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-xs text-faint">
                        {meta.label} · {refOf(item)}
                        <span className="flex-1" />
                        {item.kind === "approval" ? <Countdown approval={item.approval} /> : item.at ? formatRelative(item.at) : null}
                      </span>
                      <span className="truncate font-medium text-ink">{titleOf(item)}</span>
                      <span className="truncate text-xs text-faint">
                        {item.kind === "approval" ? item.approval.detail : item.sub}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <footer className="flex h-[34px] shrink-0 items-center gap-3.5 border-t border-line px-5 text-xs text-faint">
          <span>J K move</span><span>A allow</span><span>D don’t allow</span><span>E done</span>
        </footer>
      </section>

      <section aria-label="Selected item" className="h-full min-w-0 flex-[999_1_460px] overflow-y-auto px-8 py-6">
        {selected ? <Detail item={selected} /> : <EmptyState title="Pick an item" />}
      </section>
    </div>
  );
}

function Detail({ item }: { item: NeedsYouItem }) {
  const meta = KIND[item.kind];
  if (item.kind === "approval") {
    const a = item.approval;
    const facts = [
      ["Tool", a.tool ?? "—"],
      ["Reach", a.reach],
      ["Issue", `${a.issueId} · ${item.issueTitle}`],
      ["Can be allowed", a.macOnly ? "Only at the Mac" : "Here, in Baryon or on the phone"],
    ];
    return (
      <div className="flex max-w-[680px] flex-col gap-[18px]">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="warn">Approval · {a.risk} risk</Pill>
          <Link href={`/issues/${a.issueId}`} className="text-xs text-muted hover:text-ink">{a.issueId} · {item.issueTitle}</Link>
        </div>
        <h1 className="text-xl font-semibold leading-snug tracking-[-0.015em]">{a.title}</h1>
        {a.reason && (
          <div className="flex flex-col gap-2">
            <h2 className="text-xs font-medium text-faint">Why</h2>
            <p className="leading-relaxed text-soft">{a.reason}</p>
          </div>
        )}
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-[10px] border border-transparent px-4 py-3.5 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-xs text-faint">{k}</dt>
              <dd className="truncate text-ink-2">{v}</dd>
            </div>
          ))}
        </dl>
        <ApprovalCard approval={a} compact />
        <p className="text-xs leading-relaxed text-faint">
          Allow asks Baryon to confirm with Touch ID before the step runs. Don’t allow goes straight through. Baryon records either answer in its approvals log.
        </p>
      </div>
    );
  }

  const target =
    item.kind === "plan" ? `/plans/${item.issueId}` : item.kind === "merge" ? `/pulls/${item.prNumber}` : `/issues/${item.issueId}`;
  return (
    <div className="flex max-w-[680px] flex-col gap-4">
      <div className="flex items-center gap-2">
        <Pill tone={meta.tone}>{meta.label}</Pill>
        <span className="text-xs text-muted">{refOf(item)}</span>
      </div>
      <h1 className="text-xl font-semibold leading-snug tracking-[-0.015em]">{titleOf(item)}</h1>
      <p className="text-soft">{item.sub}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={target} className={buttonClass("primary", "md")}>
          {item.kind === "plan" ? "Review the plan" : item.kind === "merge" ? "Review and merge" : item.kind === "review" ? "Review the work" : "Open the issue"}
        </Link>
        {item.kind === "review" && <Button size="md" onClick={() => baryonActions.markReviewed(item.issueId)}>Mark done</Button>}
        {item.kind === "run_failed" && (
          <Button size="md" onClick={() => baryonActions.toast("Placeholder: re-runs the job on Neutrino (ntr run rerun).")}>Re-run</Button>
        )}
      </div>
    </div>
  );
}
