"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckIcon, CloseIcon, PullRequestIcon, RunIcon } from "@/app/_components/icons";
import { Avatar, BaryonAvatar, Crumbs, EmptyState, PageHeader, Pill, ProjectTile, buttonClass, cx } from "@/app/_components/ui";
import { baryonActions, pullByNumber, useBaryon } from "@/app/_data/baryon-store";
import type { DiffLine, PullRequest } from "@/lib/baryon-types";

const PR_TONE = { open: "ok", merged: "violet", closed: "neutral" } as const;
const prLabel = (pull: PullRequest) => (pull.state === "open" ? (pull.ready ? "Open · ready to merge" : "Open") : pull.state === "merged" ? "Merged" : "Closed");

export function PullsListView() {
  const { pulls } = useBaryon();
  return (
    <>
      <PageHeader>
        <PullRequestIcon className="text-ink-2" />
        <h1 className="flex-1 text-[13px] font-semibold">Pull requests</h1>
        <span className="text-xs text-faint">on Neutrino · mini:muon</span>
      </PageHeader>
      <div className="flex-1 overflow-y-auto">
        {pulls.length === 0 ? (
          <EmptyState title="No pull requests" />
        ) : (
          pulls.map((pull) => (
            <Link key={pull.number} href={`/pulls/${pull.number}`} className="flex h-12 items-center gap-3 border-b border-line-soft px-6 hover:bg-hover">
              <PullRequestIcon size={14} className={pull.state === "open" ? "text-ok-ink" : "text-violet-ink"} />
              <span className="w-12 text-xs text-faint">#{pull.number}</span>
              <span className="flex-1 truncate font-medium text-ink">{pull.title}</span>
              <span className="hidden font-mono text-xs text-faint sm:inline">{pull.branch} → {pull.base}</span>
              <span className="text-xs text-muted">{pull.issueId}</span>
              <Pill tone={PR_TONE[pull.state]}>{prLabel(pull)}</Pill>
            </Link>
          ))
        )}
      </div>
    </>
  );
}

function DiffRow({ line }: { line: DiffLine }) {
  return (
    <div
      className={cx(
        "flex min-h-[22px] items-center pr-3 font-mono text-xs leading-[22px]",
        line.sign === "+" && "bg-ok-soft text-[#c9f0d6]",
        line.sign === "-" && "bg-danger-soft text-[#f5c2c7]",
        line.sign === "@" && "bg-surface text-faint",
        line.sign === " " && "text-muted"
      )}
    >
      <span className="w-[34px] shrink-0 pr-2 text-right text-[#4a4d54]">{line.old ?? ""}</span>
      <span className="w-[34px] shrink-0 pr-2 text-right text-[#4a4d54]">{line.new ?? ""}</span>
      <span className="w-3.5 shrink-0 text-ghost">{line.sign === "@" ? "" : line.sign}</span>
      <span className="whitespace-pre">{line.code}</span>
    </div>
  );
}

export function PullRequestView({ number }: { number: number }) {
  const baryon = useBaryon();
  const pull = pullByNumber(baryon, number);
  const [fileIndex, setFileIndex] = useState(0);

  if (!pull) return <EmptyState title={`Pull request #${number} not found`}><Link href="/pulls" className="text-muted hover:text-ink">All pull requests</Link></EmptyState>;

  const file = pull.files[Math.min(fileIndex, pull.files.length - 1)];
  const inline = pull.secondOpinion?.inline;
  const projectId = pull.issueId.split("-")[0];

  return (
    <>
      <PageHeader>
        <Crumbs
          items={[
            { label: <><ProjectTile projectId={projectId} />{pull.issueId}</>, href: `/issues/${pull.issueId}` },
            { label: `Pull request #${pull.number}` },
          ]}
        />
        <span className="flex-1" />
        <span className="text-xs text-faint">on Neutrino · {pull.repo}</span>
      </PageHeader>

      <div className="shrink-0 border-b border-line px-6 pt-[18px]">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[19px] font-semibold tracking-[-0.015em]">{pull.title}</h1>
          <Pill tone={PR_TONE[pull.state]}>{prLabel(pull)}</Pill>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-faint">
          <span className="font-mono text-muted">{pull.branch} → {pull.base}</span>
          <span>·</span>
          <span>by {pull.author}, {pull.sessionNote}</span>
          <span>·</span>
          <span>{pull.commits} commits, +{pull.additions} −{pull.deletions}</span>
        </div>
        {/* TODO(builder): Conversation, Checks and Commits tabs read from Neutrino. */}
        <nav aria-label="Pull request sections" className="mt-3.5 flex gap-1">
          <span className="px-2.5 py-2 text-faint">Conversation</span>
          <span className="-mb-px border-b-2 border-ink px-2.5 py-2 font-medium text-ink">Files {pull.files.length}</span>
          <span className="px-2.5 py-2 text-faint">Checks {pull.checks.length}</span>
          <span className="px-2.5 py-2 text-faint">Commits {pull.commits}</span>
        </nav>
      </div>

      <div className="flex min-h-0 flex-1 flex-wrap overflow-auto">
        <nav aria-label="Changed files" className="flex max-w-full flex-[1_1_200px] flex-col gap-px border-r border-line px-2 py-3">
          {pull.files.map((f, index) => (
            <button
              type="button"
              key={f.path}
              onClick={() => setFileIndex(index)}
              className={cx("flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-left font-mono text-xs", index === fileIndex ? "bg-raised text-ink" : "text-muted hover:bg-hover")}
              title={f.path}
            >
              <span className="min-w-0 flex-1 truncate">{f.path.split("/").pop()}</span>
              <span className="text-[11px] text-ok-ink">+{f.additions}</span>
              <span className="text-[11px] text-danger-ink">−{f.deletions}</span>
            </button>
          ))}
        </nav>

        <section aria-label="Diff" className="min-w-0 flex-[999_1_420px] px-4 py-3.5">
          <div className="overflow-hidden rounded-lg border border-transparent">
            <div className="flex h-9 items-center gap-2 border-b border-transparent bg-surface px-3 font-mono text-xs text-ink-2">
              {file.path}
            </div>
            <div className="overflow-x-auto">
              {file.lines.map((line, index) => (
                <div key={index}>
                  <DiffRow line={line} />
                  {inline && inline.file === file.path && inline.line === line.new && (
                    <div className="mx-3 my-2 ml-[90px] flex flex-col gap-1.5 rounded-lg border border-transparent bg-[#0d0d14] px-3 py-2.5 font-sans">
                      <span className="text-xs text-faint"><span className="font-medium text-[#c9c4f5]">Second opinion</span> · {pull.secondOpinion?.model} · line {inline.line}</span>
                      <span className="leading-relaxed text-soft">{inline.text}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside aria-label="Review" className="flex max-w-full flex-[1_1_280px] flex-col gap-4 border-l border-line px-4 pb-5 pt-3.5">
          <div className="flex flex-col gap-1.5">
            <h2 className="mb-1 text-xs font-medium text-faint">Checks · runs on Neutrino</h2>
            {pull.checks.map((check) => (
              <div key={check.name} className="flex h-[26px] items-center gap-2">
                <span className={cx("flex h-3.5 w-3.5 items-center justify-center rounded-full text-[#08090a]", check.state === "passed" ? "bg-ok" : check.state === "failed" ? "bg-danger" : "bg-warn")}>
                  {check.state === "passed" ? <CheckIcon size={10} strokeWidth={2.4} /> : check.state === "failed" ? <CloseIcon size={9} strokeWidth={2.4} /> : <RunIcon size={10} />}
                </span>
                <span className="flex-1 text-ink-2">{check.name}</span>
                <span className="text-xs text-faint">{check.runner} · {check.duration}</span>
              </div>
            ))}
          </div>

          {pull.secondOpinion && (
            <div className="flex flex-col gap-2 rounded-[10px] border border-transparent bg-[#0d0d14] p-3">
              <span className="font-semibold text-ink">Second opinion: {pull.secondOpinion.verdict === "approve" ? "approve" : "changes requested"}</span>
              <span className="text-xs text-faint">{pull.secondOpinion.model} read the diff and the issue</span>
              <ul className="ml-4 list-disc leading-relaxed text-soft">
                {pull.secondOpinion.notes.map((note) => <li key={note}>{note}</li>)}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <h2 className="mb-1 text-xs font-medium text-faint">Author</h2>
            <span className="flex h-[26px] items-center gap-2 text-ink-2"><BaryonAvatar size={18} />{pull.author}</span>
            <h2 className="mb-1 mt-2 text-xs font-medium text-faint">Reviewers</h2>
            {pull.reviewers.map((reviewer) => (
              <span key={reviewer.name} className="flex h-[26px] items-center gap-2">
                <Avatar name={reviewer.name} size={18} />
                <span className="flex-1 text-ink-2">{reviewer.name}</span>
                <span className={cx("text-xs", reviewer.state === "pending" ? "text-warn-ink" : reviewer.state === "approved" ? "text-ok-ink" : "text-danger-ink")}>
                  {reviewer.state === "pending" ? "your review" : reviewer.state}
                </span>
              </span>
            ))}
          </div>

          <div className="flex-1" />
          {pull.state === "open" ? (
            <div className="flex flex-col gap-2 border-t border-line pt-3.5">
              <button type="button" onClick={() => baryonActions.mergePullRequest(pull.number)} className={buttonClass("primary", "md")}>Approve and merge</button>
              <span className="text-xs leading-relaxed text-faint">Squash into {pull.base} and close {pull.issueId}. Neutrino signs the merge with your key after Touch ID.</span>
              <button type="button" onClick={() => baryonActions.requestChanges(pull.number)} className={buttonClass("outline", "md")}>Request changes from Baryon</button>
            </div>
          ) : (
            <p className="border-t border-line pt-3.5 text-xs text-faint">This pull request is {pull.state}.</p>
          )}
        </aside>
      </div>
    </>
  );
}

export function RunsView() {
  const { links } = useBaryon();
  const runs = links.filter((link) => link.lastRun);
  return (
    <>
      <PageHeader>
        <RunIcon className="text-ink-2" />
        <h1 className="flex-1 text-[13px] font-semibold">Runs</h1>
        <span className="text-xs text-faint">on Neutrino · placeholder data</span>
      </PageHeader>
      <div className="flex-1 overflow-y-auto">
        {/* TODO(builder): list runs from `ntr runs` (spec §6). */}
        {runs.map((link) => (
          <div key={link.lastRun!.id} className="flex h-12 items-center gap-3 border-b border-line-soft px-6">
            <span className={cx("h-2 w-2 rounded-full", link.lastRun!.state === "passed" ? "bg-ok" : link.lastRun!.state === "failed" ? "bg-danger" : "bg-warn")} />
            <span className="w-20 text-xs text-faint">Run #{link.lastRun!.id}</span>
            <span className="flex-1 truncate font-mono text-xs text-ink-2">{link.branch}</span>
            <span className="text-xs text-faint">{link.lastRun!.runner}</span>
            <Link href={`/issues/${link.issueId}`} className="text-xs text-muted hover:text-ink">{link.issueId}</Link>
            <span className="w-14 text-right text-xs capitalize text-soft">{link.lastRun!.state}</span>
          </div>
        ))}
      </div>
    </>
  );
}
