import type { RefObject } from "react";
import Image from "next/image";
import type { PendingShortcut } from "@/app/_components/dashboard-types";
import { DueDateBadge, GitBranchBadge, PriorityBadge, StatusBadge } from "@/app/_components/issue-badges";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/app/_components/issue-options";
import { STATUS, type DueFilter, type Issue, type IssueListMeta, type Priority, type Project, type Status, type User } from "@/lib/vector-domain";

type IssueWorkspaceProps = {
  projects: Project[];
  currentUser: User | null;
  filteredIssues: Issue[];
  issueListMeta: IssueListMeta | null;
  issuesLoading: boolean;
  safeFocusedIndex: number;
  selectedIssueId: string | null;
  selectedProjectId: string | null;
  selectedStatus: Status | null;
  selectedPriority: Priority | null;
  searchQuery: string;
  dueFilter: DueFilter;
  pendingShortcut: PendingShortcut;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onProjectFilterChange: (projectId: string | null) => void;
  onStatusFilterChange: (status: Status | null) => void;
  onPriorityFilterChange: (priority: Priority | null) => void;
  onDueFilterChange: (dueFilter: DueFilter) => void;
  onSaveView: () => void;
  onResetFilters: () => void;
  onCreateIssue: () => void;
  onPageChange: (page: number) => void;
  onSelectIssue: (issueId: string) => void;
};

const FILTER_SELECT_CLASS =
  "shrink-0 cursor-pointer rounded-md border border-line bg-raised px-2.5 py-1 text-xs text-dim transition-colors hover:border-line-strong hover:text-ink focus:outline-none";

function SkeletonRow({ index }: { index: number }) {
  return (
    <div className="flex items-center gap-4 px-6 py-3.5" style={{ opacity: 1 - index * 0.11 }}>
      <div className="skeleton h-3 w-14 rounded" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="skeleton h-3 rounded" style={{ width: `${52 - (index * 7) % 28}%` }} />
        <div className="skeleton h-2.5 rounded" style={{ width: `${34 + (index * 11) % 30}%` }} />
      </div>
      <div className="skeleton h-3 w-20 rounded" />
      <div className="skeleton h-3 w-16 rounded" />
      <div className="skeleton h-6 w-6 rounded-full" />
    </div>
  );
}

export function IssueWorkspace({
  projects,
  currentUser,
  filteredIssues,
  issueListMeta,
  issuesLoading,
  safeFocusedIndex,
  selectedIssueId,
  selectedProjectId,
  selectedStatus,
  selectedPriority,
  searchQuery,
  dueFilter,
  pendingShortcut,
  searchInputRef,
  onSearchChange,
  onProjectFilterChange,
  onStatusFilterChange,
  onPriorityFilterChange,
  onDueFilterChange,
  onSaveView,
  onResetFilters,
  onCreateIssue,
  onPageChange,
  onSelectIssue,
}: IssueWorkspaceProps) {
  const firstVisibleIssue = issueListMeta && issueListMeta.total > 0
    ? ((issueListMeta.page - 1) * issueListMeta.pageSize) + 1
    : 0;
  const lastVisibleIssue = issueListMeta
    ? Math.min(issueListMeta.page * issueListMeta.pageSize, issueListMeta.total)
    : filteredIssues.length;
  const hasActiveFilters = Boolean(selectedProjectId || selectedStatus || selectedPriority || searchQuery || dueFilter !== "any");

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-canvas">
      {/* Command bar */}
      <header className="flex min-h-14 shrink-0 flex-col items-stretch justify-between gap-3 border-b border-line bg-surface/60 px-4 py-2.5 sm:px-6 md:flex-row md:items-center">
        <div className="flex max-w-full flex-1 items-center gap-4 md:max-w-md">
          <div className="relative w-full">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-faint">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search issues…"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full rounded-md border border-line bg-raised py-1.5 pl-9 pr-16 text-[13px] text-ink placeholder:text-ghost transition-colors hover:border-line-strong focus:border-accent/50 focus:outline-none"
            />
            <span className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2.5">
              {searchQuery ? (
                <button
                  onClick={() => onSearchChange("")}
                  className="rounded px-1 text-[11px] text-faint hover:text-ink"
                >
                  Clear
                </button>
              ) : (
                <span className="kbd">/</span>
              )}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-md border border-line bg-raised p-0.5">
            <button
              onClick={() => onStatusFilterChange(null)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                !selectedStatus ? "bg-overlay text-ink" : "text-faint hover:text-dim"
              }`}
            >
              All
            </button>
            <button
              onClick={() => onStatusFilterChange(STATUS.IN_PROGRESS)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedStatus === STATUS.IN_PROGRESS ? "bg-overlay text-ink" : "text-faint hover:text-dim"
              }`}
            >
              Active
            </button>
          </div>

          <button
            onClick={onCreateIssue}
            disabled={!currentUser}
            className="flex items-center gap-2 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Issue
            <span className="rounded bg-accent-ink/15 px-1 py-px font-mono text-[9px] font-bold leading-none">C</span>
          </button>
        </div>
      </header>

      {/* Filter rail */}
      <section className="flex min-h-10 shrink-0 select-none items-center gap-2.5 overflow-x-auto border-b border-line bg-surface/30 px-4 py-1.5 text-xs text-faint sm:px-6">
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em]">Filter</span>
        <select
          value={selectedProjectId || ""}
          onChange={(e) => onProjectFilterChange(e.target.value || null)}
          className={FILTER_SELECT_CLASS}
        >
          <option value="">All Projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>{project.name}</option>
          ))}
        </select>

        <select
          value={selectedStatus || ""}
          onChange={(e) => onStatusFilterChange(e.target.value ? e.target.value as Status : null)}
          className={FILTER_SELECT_CLASS}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>

        <select
          value={selectedPriority || ""}
          onChange={(e) => onPriorityFilterChange(e.target.value ? e.target.value as Priority : null)}
          className={FILTER_SELECT_CLASS}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>

        <div className="flex shrink-0 rounded-md border border-line bg-raised p-0.5" role="group" aria-label="Due date filter">
          {([
            { value: "any", label: "Any due" },
            { value: "overdue", label: "Overdue" },
            { value: "soon", label: "Due soon" },
          ] as const).map((option) => (
            <button
              key={option.value}
              onClick={() => onDueFilterChange(option.value)}
              className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                dueFilter === option.value
                  ? option.value === "overdue"
                    ? "bg-danger/15 text-danger"
                    : "bg-overlay text-ink"
                  : "text-faint hover:text-dim"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {hasActiveFilters && (
          <span className="flex shrink-0 items-center gap-2.5 md:ml-auto">
            <button
              onClick={onSaveView}
              className="font-medium text-dim transition-colors hover:text-ink"
            >
              Save view
            </button>
            <button
              onClick={onResetFilters}
              className="font-medium text-accent transition-opacity hover:opacity-80"
            >
              Reset
            </button>
          </span>
        )}
      </section>

      {/* Issue list */}
      <section className="flex-1 overflow-y-auto">
        {issuesLoading ? (
          <div className="divide-y divide-line/50">
            {Array.from({ length: 8 }, (_, index) => (
              <SkeletonRow key={index} index={index} />
            ))}
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 p-8 text-center">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-raised text-faint">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 15.75l-2.489-2.489m0 0a3.375 3.375 0 10-4.773-4.773 3.375 3.375 0 004.774 4.774zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-dim">No issues match the current filters</p>
            <p className="text-xs text-faint">
              Press <span className="kbd mx-0.5">C</span> to create a new issue
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line/50">
            {filteredIssues.map((issue, index) => {
              const isSelected = selectedIssueId === issue.id;
              const isFocused = safeFocusedIndex === index;
              return (
                <div
                  key={issue.id}
                  onClick={() => onSelectIssue(issue.id)}
                  className={`relative flex cursor-pointer select-none flex-wrap items-center gap-3 px-4 py-3 transition-colors duration-100 sm:flex-nowrap sm:gap-4 sm:px-6 ${
                    isSelected ? "bg-accent/[0.06]" : isFocused ? "bg-hover" : "hover:bg-hover"
                  }`}
                >
                  {(isSelected || isFocused) && (
                    <span
                      className={`absolute inset-y-0 left-0 w-0.5 ${isSelected ? "bg-accent" : "bg-line-strong"}`}
                    />
                  )}

                  <span className="w-16 shrink-0 font-mono text-[11px] font-medium tabular-nums text-faint">
                    {issue.id}
                  </span>

                  <div className="min-w-0 flex-1 sm:pr-4">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-ink">
                        {issue.title}
                      </span>
                      {issue.gitBranch && <GitBranchBadge branch={issue.gitBranch} />}
                    </div>
                    {issue.description && (
                      <p className="mt-0.5 max-w-lg truncate text-xs text-faint">{issue.description}</p>
                    )}
                  </div>

                  <div className="flex w-full shrink-0 items-center gap-3 sm:w-auto sm:gap-4">
                    <DueDateBadge dueDate={issue.dueDate} status={issue.status} />
                    <StatusBadge status={issue.status} />
                    <PriorityBadge priority={issue.priority} />

                    <div
                      className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-raised"
                      title={issue.assignee?.name ?? "Unassigned"}
                    >
                      {issue.assignee?.avatarUrl ? (
                        <Image
                          src={issue.assignee.avatarUrl}
                          alt={issue.assignee.name}
                          width={24}
                          height={24}
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-mono text-[10px] font-bold text-faint">
                          {issue.assignee?.name?.[0] || "·"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Status bar */}
      <footer className="flex min-h-7 shrink-0 select-none flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-1 font-mono text-[10px] text-faint sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {filteredIssues[safeFocusedIndex]?.id || "—"}
          </span>
          <span className="text-ghost">·</span>
          {pendingShortcut ? (
            <span className="text-accent">
              {pendingShortcut === "status" ? "status" : "priority"} armed — press a key, esc cancels
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <span className="kbd">j</span>
              <span className="kbd">k</span>
              move
              <span className="kbd ml-1.5">↵</span>
              open
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {issueListMeta && (
            <span className="tabular-nums">
              {firstVisibleIssue}–{lastVisibleIssue} of {issueListMeta.total}
            </span>
          )}
          <div className="flex items-center gap-1">
            <button
              onClick={() => issueListMeta && onPageChange(issueListMeta.page - 1)}
              disabled={!issueListMeta?.hasPreviousPage || issuesLoading}
              className="rounded border border-line px-1.5 py-0.5 text-dim transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              ‹
            </button>
            <button
              onClick={() => issueListMeta && onPageChange(issueListMeta.page + 1)}
              disabled={!issueListMeta?.hasNextPage || issuesLoading}
              className="rounded border border-line px-1.5 py-0.5 text-dim transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              ›
            </button>
          </div>
          <span className="flex items-center gap-1">
            <span className="kbd">?</span> help
          </span>
        </div>
      </footer>
    </main>
  );
}
