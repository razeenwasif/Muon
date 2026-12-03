"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDownIcon, ChevronRightIcon, PlusIcon, PriorityIcon, StatusIcon } from "@/app/_components/icons";
import { IssueFilterBar, IssueViewHeader } from "@/app/_components/issue-view-chrome";
import { PRIORITY_OPTIONS, STATUS_GROUP_ORDER, STATUS_LABEL, STATUS_OPTIONS, formatShortDate } from "@/app/_components/issue-options";
import { AssigneeAvatar, BranchChip, DueChip, SessionChip } from "@/app/_components/issue-row-parts";
import { EmptyState, cx } from "@/app/_components/ui";
import { useWorkspace } from "@/app/_components/workspace-provider";
import { sessionForIssue, useBaryon } from "@/app/_data/baryon-store";
import { useKeymap, type Keymap } from "@/app/_hooks/use-hotkeys";
import type { Issue, Status } from "@/lib/vector-domain";

export function IssueListView() {
  const router = useRouter();
  const ws = useWorkspace();
  const { issueList, actions, auth } = ws;
  const baryon = useBaryon();
  const [collapsed, setCollapsed] = useState<Set<Status>>(() => new Set());
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, HTMLAnchorElement>());

  const groups = useMemo(
    () =>
      STATUS_GROUP_ORDER.map((status) => ({
        status,
        issues: issueList.issues.filter((issue) => issue.status === status),
      })).filter((group) => group.issues.length > 0),
    [issueList.issues]
  );

  // Keyboard order follows what's on screen, skipping collapsed groups.
  const visible = useMemo(
    () => groups.flatMap((group) => (collapsed.has(group.status) ? [] : group.issues)),
    [groups, collapsed]
  );
  const focusedIndex = Math.max(0, visible.findIndex((issue) => issue.id === focusedId));
  const focused: Issue | undefined = visible[focusedIndex];

  // ⌘K acts on the focused issue.
  const { setContextIssue } = ws;
  useEffect(() => {
    setContextIssue(focused ?? null);
  }, [focused, setContextIssue]);
  useEffect(() => () => setContextIssue(null), [setContextIssue]);

  const move = (delta: number) => {
    const next = visible[Math.min(visible.length - 1, Math.max(0, focusedIndex + delta))];
    if (!next) return;
    setFocusedId(next.id);
    rowRefs.current.get(next.id)?.scrollIntoView({ block: "nearest" });
  };

  const keymap: Keymap = {
    j: () => move(1),
    ArrowDown: () => move(1),
    k: () => move(-1),
    ArrowUp: () => move(-1),
    Enter: () => focused && router.push(`/issues/${focused.id}`),
    o: () => focused && router.push(`/issues/${focused.id}`),
    i: () => focused && auth.currentUser && void actions.updateIssueField(focused.id, "assigneeId", auth.currentUser.id),
    b: () => focused && ws.openSendToBaryon(focused),
  };
  for (const option of STATUS_OPTIONS) {
    keymap[`s ${option.key}`] = () => focused && void actions.updateIssueField(focused.id, "status", option.value);
  }
  for (const option of PRIORITY_OPTIONS) {
    keymap[`p ${option.key}`] = () => focused && void actions.updateIssueField(focused.id, "priority", option.value);
  }
  useKeymap(keymap);

  const toggleGroup = (status: Status) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });

  const createIn = (status: Status) => {
    actions.setNewIssue((prev) => ({ ...prev, status }));
    ws.openOverlay("create");
  };

  const meta = issueList.issueListMeta;

  return (
    <>
      <IssueViewHeader layout="list" />
      <IssueFilterBar />
      <div className="min-h-0 flex-1 overflow-auto">
        {issueList.issuesLoading && issueList.issues.length === 0 ? (
          <div>
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="flex h-10 items-center gap-3 border-b border-line-soft px-6" style={{ opacity: 1 - index * 0.1 }}>
                <div className="skeleton h-3 w-4 rounded" />
                <div className="skeleton h-3 w-14 rounded" />
                <div className="skeleton h-3 rounded" style={{ width: `${48 - ((index * 7) % 24)}%` }} />
              </div>
            ))}
          </div>
        ) : visible.length === 0 && groups.length === 0 ? (
          <EmptyState title={issueList.activeFilterTab !== "all" && !auth.currentUser ? "Sign in to see your issues" : "No issues match"}>
            Press <span className="kbd mx-0.5">C</span> to create one
          </EmptyState>
        ) : (
          <div className="min-w-[760px]">
            {groups.map((group) => {
              const isCollapsed = collapsed.has(group.status);
              return (
                <section key={group.status} aria-label={STATUS_LABEL[group.status]}>
                  <h2 className="sticky top-0 z-10 flex h-9 items-center gap-2.5 border-b border-line bg-surface pl-3 pr-3 text-[13px] font-medium text-ink">
                    <button
                      type="button"
                      aria-label={isCollapsed ? `Expand ${STATUS_LABEL[group.status]}` : `Collapse ${STATUS_LABEL[group.status]}`}
                      aria-expanded={!isCollapsed}
                      onClick={() => toggleGroup(group.status)}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-faint hover:text-ink"
                    >
                      {isCollapsed ? <ChevronRightIcon size={12} /> : <ChevronDownIcon size={12} />}
                    </button>
                    <StatusIcon status={group.status} />
                    <span>{STATUS_LABEL[group.status]}</span>
                    <span className="font-normal text-faint">{group.issues.length}</span>
                    <span className="flex-1" />
                    <button
                      type="button"
                      aria-label={`New issue in ${STATUS_LABEL[group.status]}`}
                      disabled={!auth.currentUser}
                      onClick={() => createIn(group.status)}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-faint hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <PlusIcon size={14} />
                    </button>
                  </h2>
                  {!isCollapsed &&
                    group.issues.map((issue) => {
                      const session = sessionForIssue(baryon, issue.id);
                      const isFocused = focused?.id === issue.id;
                      return (
                        <Link
                          key={issue.id}
                          href={`/issues/${issue.id}`}
                          ref={(el) => {
                            if (el) rowRefs.current.set(issue.id, el);
                            else rowRefs.current.delete(issue.id);
                          }}
                          onMouseMove={() => !isFocused && setFocusedId(issue.id)}
                          className={cx(
                            "flex h-10 items-center gap-2.5 border-b border-line-soft pl-6 pr-4",
                            isFocused ? "bg-hover" : "hover:bg-hover"
                          )}
                        >
                          <span className="flex w-4 shrink-0"><PriorityIcon priority={issue.priority} /></span>
                          <span className="w-[62px] shrink-0 text-xs tabular-nums text-faint">{issue.id}</span>
                          <StatusIcon status={issue.status} />
                          <span className="min-w-0 flex-1 truncate font-medium text-ink">{issue.title}</span>
                          <SessionChip session={session} />
                          <BranchChip branch={session?.branch ?? issue.gitBranch} />
                          <DueChip issue={issue} />
                          <span className="flex w-5 shrink-0 justify-center"><AssigneeAvatar issue={issue} session={session} /></span>
                          <span className="w-12 shrink-0 text-right text-xs text-faint">{formatShortDate(issue.createdAt)}</span>
                        </Link>
                      );
                    })}
                </section>
              );
            })}
          </div>
        )}
      </div>
      {meta && meta.totalPages > 1 && (
        <footer className="flex h-9 shrink-0 items-center justify-end gap-3 border-t border-line px-4 text-xs text-faint">
          <span className="tabular-nums">
            {(meta.page - 1) * meta.pageSize + 1}–{Math.min(meta.page * meta.pageSize, meta.total)} of {meta.total}
          </span>
          <button type="button" disabled={!meta.hasPreviousPage} onClick={() => void issueList.refreshIssues(meta.page - 1)} className="cursor-pointer rounded border border-line-strong px-2 py-0.5 text-muted hover:text-ink disabled:opacity-40">Previous</button>
          <button type="button" disabled={!meta.hasNextPage} onClick={() => void issueList.refreshIssues(meta.page + 1)} className="cursor-pointer rounded border border-line-strong px-2 py-0.5 text-muted hover:text-ink disabled:opacity-40">Next</button>
        </footer>
      )}
    </>
  );
}
