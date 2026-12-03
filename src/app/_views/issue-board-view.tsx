"use client";

import { useState } from "react";
import Link from "next/link";
import { PlusIcon, PriorityIcon, StatusIcon } from "@/app/_components/icons";
import { IssueFilterBar, IssueViewHeader } from "@/app/_components/issue-view-chrome";
import { BOARD_ORDER, STATUS_LABEL } from "@/app/_components/issue-options";
import { AssigneeAvatar, DueChip, SessionChip } from "@/app/_components/issue-row-parts";
import { cx } from "@/app/_components/ui";
import { useWorkspace } from "@/app/_components/workspace-provider";
import { sessionForIssue, useBaryon } from "@/app/_data/baryon-store";
import type { Status } from "@/lib/vector-domain";

export function IssueBoardView() {
  const ws = useWorkspace();
  const { issueList, actions, auth } = ws;
  const baryon = useBaryon();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<Status | null>(null);

  const createIn = (status: Status) => {
    actions.setNewIssue((prev) => ({ ...prev, status }));
    ws.openOverlay("create");
  };

  // Dropping a card on another column changes its status. TODO(builder):
  // keep the card's place within the column (spec: sortOrder) once it exists.
  const drop = (status: Status) => {
    const issue = issueList.issues.find((i) => i.id === dragging);
    setDragging(null);
    setOver(null);
    if (issue && issue.status !== status) void actions.updateIssueField(issue.id, "status", status);
  };

  return (
    <>
      <IssueViewHeader layout="board" />
      <IssueFilterBar />
      <div className="min-h-0 flex-1 overflow-auto px-4 pb-4 pt-3">
        <div className="flex min-w-[1040px] items-start gap-3">
          {BOARD_ORDER.map((status) => {
            const cards = issueList.issues.filter((issue) => issue.status === status);
            return (
              <section
                key={status}
                aria-label={STATUS_LABEL[status]}
                onDragOver={(event) => {
                  if (!dragging) return;
                  event.preventDefault();
                  setOver(status);
                }}
                onDragLeave={() => setOver((current) => (current === status ? null : current))}
                onDrop={(event) => {
                  event.preventDefault();
                  drop(status);
                }}
                className={cx("flex min-w-[250px] flex-1 flex-col gap-2 rounded-lg p-1 transition-colors", over === status && "bg-surface")}
              >
                <h2 className="flex h-8 items-center gap-2 pl-1.5 pr-1 text-[13px] font-medium text-ink">
                  <StatusIcon status={status} />
                  <span>{STATUS_LABEL[status]}</span>
                  <span className="font-normal text-faint">{cards.length}</span>
                  <span className="flex-1" />
                  <button
                    type="button"
                    aria-label={`New issue in ${STATUS_LABEL[status]}`}
                    disabled={!auth.currentUser}
                    onClick={() => createIn(status)}
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-faint hover:bg-hover hover:text-ink disabled:opacity-40"
                  >
                    <PlusIcon size={14} />
                  </button>
                </h2>
                {cards.map((issue) => {
                  const session = sessionForIssue(baryon, issue.id);
                  return (
                    <Link
                      key={issue.id}
                      href={`/issues/${issue.id}`}
                      draggable={Boolean(auth.currentUser)}
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = "move";
                        setDragging(issue.id);
                      }}
                      onDragEnd={() => {
                        setDragging(null);
                        setOver(null);
                      }}
                      className={cx(
                        "flex flex-col gap-2 rounded-lg border bg-[#121315] px-3 pb-3 pt-2.5 transition-colors hover:border-line-strong",
                        dragging === issue.id ? "border-transparent opacity-60" : "border-transparent"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <span className="flex-1 text-xs text-faint">{issue.id}</span>
                        <AssigneeAvatar issue={issue} session={session} />
                      </span>
                      <span className="font-medium leading-snug text-ink">{issue.title}</span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="flex h-5 w-[22px] items-center justify-center rounded-[5px] border border-line-strong">
                          <PriorityIcon priority={issue.priority} size={14} />
                        </span>
                        <SessionChip session={session} />
                        <DueChip issue={issue} />
                      </span>
                    </Link>
                  );
                })}
                <button
                  type="button"
                  disabled={!auth.currentUser}
                  onClick={() => createIn(status)}
                  className="flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border bg-surface border-transparent text-xs text-faint hover:text-ink disabled:opacity-40"
                >
                  <PlusIcon size={12} />
                  New issue
                </button>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
