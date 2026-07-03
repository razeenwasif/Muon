import type { RefObject } from "react";
import Image from "next/image";
import type { PendingShortcut } from "@/app/_components/dashboard-types";
import { DueDateBadge, PriorityBadge, StatusBadge } from "@/app/_components/issue-badges";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/app/_components/issue-options";
import { STATUS, type Issue, type IssueListMeta, type Priority, type Project, type Status, type User } from "@/lib/vector-domain";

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
  pendingShortcut: PendingShortcut;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onProjectFilterChange: (projectId: string | null) => void;
  onStatusFilterChange: (status: Status | null) => void;
  onPriorityFilterChange: (priority: Priority | null) => void;
  onResetFilters: () => void;
  onCreateIssue: () => void;
  onPageChange: (page: number) => void;
  onSelectIssue: (issueId: string) => void;
};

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
  pendingShortcut,
  searchInputRef,
  onSearchChange,
  onProjectFilterChange,
  onStatusFilterChange,
  onPriorityFilterChange,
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

  return (
    <main className="flex-1 flex flex-col min-h-0 min-w-0 bg-[#090c15]">
      <header className="min-h-16 border-b border-white/5 px-4 py-3 flex flex-col items-stretch justify-between gap-3 shrink-0 bg-[#0d111e]/30 sm:px-6 md:flex-row md:items-center">
        <div className="flex items-center gap-4 flex-1 max-w-full md:max-w-md">
          <div className="relative w-full">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search issue title, ID... (Press '/')"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-[#0d111e] border border-white/5 hover:border-white/10 focus:border-indigo-400 focus:outline-none rounded pl-9 pr-4 py-1.5 text-sm placeholder-gray-500 text-gray-200 transition-all duration-200"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange("")}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-300"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-[#0d111e] border border-white/5 rounded p-0.5">
            <button
              onClick={() => onStatusFilterChange(null)}
              className={`px-3 py-1 text-xs font-semibold rounded-sm transition-all ${
                !selectedStatus ? "bg-white/10 text-white" : "text-gray-400 hover:text-gray-200"
              }`}
            >
              All Status
            </button>
            <button
              onClick={() => onStatusFilterChange(STATUS.IN_PROGRESS)}
              className={`px-3 py-1 text-xs font-semibold rounded-sm transition-all ${
                selectedStatus === STATUS.IN_PROGRESS ? "bg-white/10 text-white" : "text-gray-400 hover:text-gray-200"
              }`}
            >
              Active
            </button>
          </div>

          <button
            onClick={onCreateIssue}
            disabled={!currentUser}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-indigo-500 hover:bg-indigo-600 text-white font-medium text-sm transition-all shadow-md shadow-indigo-500/10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-55"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Create Issue
            <span className="ml-1.5 px-1 py-0.2 rounded bg-white/20 text-white/90 text-[10px] font-mono leading-none">c</span>
          </button>
        </div>
      </header>

      <section className="min-h-11 px-4 py-2 border-b border-white/5 flex items-center gap-3 overflow-x-auto bg-[#070910]/40 shrink-0 select-none text-xs text-gray-400 sm:px-6">
        <span className="shrink-0">Filters:</span>
        <select
          value={selectedProjectId || ""}
          onChange={(e) => onProjectFilterChange(e.target.value || null)}
          className="shrink-0 bg-[#0d111e] border border-white/5 hover:border-white/10 rounded px-2.5 py-1 focus:outline-none cursor-pointer text-gray-300"
        >
          <option value="">All Projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>{project.name}</option>
          ))}
        </select>

        <select
          value={selectedStatus || ""}
          onChange={(e) => onStatusFilterChange(e.target.value ? e.target.value as Status : null)}
          className="shrink-0 bg-[#0d111e] border border-white/5 hover:border-white/10 rounded px-2.5 py-1 focus:outline-none cursor-pointer text-gray-300"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>

        <select
          value={selectedPriority || ""}
          onChange={(e) => onPriorityFilterChange(e.target.value ? e.target.value as Priority : null)}
          className="shrink-0 bg-[#0d111e] border border-white/5 hover:border-white/10 rounded px-2.5 py-1 focus:outline-none cursor-pointer text-gray-300"
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>

        {(selectedProjectId || selectedStatus || selectedPriority || searchQuery) && (
          <button
            onClick={onResetFilters}
            className="shrink-0 text-indigo-400 hover:text-indigo-300 font-semibold md:ml-auto"
          >
            Reset Filters
          </button>
        )}
      </section>

      <section className="flex-1 overflow-y-auto">
        {issuesLoading ? (
          <div className="flex h-full items-center justify-center p-8 text-sm text-gray-500">
            Loading issues...
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8 text-gray-500">
            <svg className="w-12 h-12 mb-3 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="text-sm font-semibold">No issues matched the filters.</p>
            <p className="text-xs text-gray-600 mt-1">Press <code className="px-1.5 py-0.5 rounded bg-white/5 text-gray-400 font-mono">c</code> to create a new task.</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {filteredIssues.map((issue, index) => {
              const isSelected = selectedIssueId === issue.id;
              const isFocused = safeFocusedIndex === index;
              return (
                <div
                  key={issue.id}
                  onClick={() => onSelectIssue(issue.id)}
                  className={`flex flex-wrap items-center gap-3 px-4 py-3.5 cursor-pointer transition-all duration-150 select-none relative sm:flex-nowrap sm:gap-4 sm:px-6 ${
                    isSelected
                      ? "bg-indigo-500/10 border-l-4 border-l-indigo-400"
                      : isFocused
                      ? "bg-white/5 border-l-4 border-l-gray-600"
                      : "hover:bg-white/[0.02]"
                  }`}
                >
                  <span className="font-mono text-xs font-bold text-gray-500 w-20 shrink-0">
                    {issue.id}
                  </span>

                  <div className="min-w-0 flex-1 pr-0 sm:pr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold truncate text-gray-200 hover:text-white">
                        {issue.title}
                      </span>
                      {issue.gitBranch && (
                        <span className="inline-flex items-center text-[10px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-400/20 px-1.5 py-0.1 rounded gap-1">
                          <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M8 7a3 3 0 100-6 3 3 0 000 6zM8 7a3 3 0 120 6m0-6a3 3 0 110 6m-3 1a3 3 0 100-6 3 3 0 000 6zm3-5h4M17 13a3 3 0 100-6 3 3 0 000 6z" />
                          </svg>
                          git
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5 max-w-lg">
                      {issue.description || "No description."}
                    </p>
                  </div>

                  <div className="flex w-full items-center gap-3 shrink-0 sm:w-auto sm:gap-4">
                    <DueDateBadge dueDate={issue.dueDate} status={issue.status} />
                    <StatusBadge status={issue.status} />
                    <PriorityBadge priority={issue.priority} />

                    <div className="w-6 h-6 rounded-full overflow-hidden bg-white/10 border border-white/5 flex items-center justify-center shrink-0">
                      {issue.assignee?.avatarUrl ? (
                        <Image
                          src={issue.assignee.avatarUrl}
                          alt={issue.assignee.name}
                          width={24}
                          height={24}
                          unoptimized
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-gray-400">
                          {issue.assignee?.name?.[0] || "—"}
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

      <footer className="min-h-7 border-t border-white/5 px-4 py-1 flex flex-wrap items-center justify-between gap-2 bg-[#06080e] shrink-0 text-[10px] text-gray-500 select-none sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            Focused: <strong className="text-gray-400">{filteredIssues[safeFocusedIndex]?.id || "—"}</strong>
          </span>
          <span className="text-gray-700">|</span>
          <span>
            {pendingShortcut
              ? `${pendingShortcut === "status" ? "Status" : "Priority"} shortcut armed. Press a mapped key or Esc.`
              : (
                <>
                  Use <kbd className="px-1 py-0.2 rounded bg-white/5 text-gray-400 font-mono">j</kbd>/<kbd className="px-1 py-0.2 rounded bg-white/5 text-gray-400 font-mono">k</kbd> to move, <kbd className="px-1 py-0.2 rounded bg-white/5 text-gray-400 font-mono">Enter</kbd> to view
                </>
              )}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {issueListMeta && (
            <span>
              {firstVisibleIssue}-{lastVisibleIssue} of {issueListMeta.total}
            </span>
          )}
          <div className="flex items-center gap-1">
            <button
              onClick={() => issueListMeta && onPageChange(issueListMeta.page - 1)}
              disabled={!issueListMeta?.hasPreviousPage || issuesLoading}
              className="rounded border border-white/5 px-2 py-0.5 text-[10px] font-semibold text-gray-400 hover:border-white/10 hover:text-gray-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Prev
            </button>
            <button
              onClick={() => issueListMeta && onPageChange(issueListMeta.page + 1)}
              disabled={!issueListMeta?.hasNextPage || issuesLoading}
              className="rounded border border-white/5 px-2 py-0.5 text-[10px] font-semibold text-gray-400 hover:border-white/10 hover:text-gray-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
          <span>Press <kbd className="px-1 py-0.2 rounded bg-white/5 text-gray-400 font-mono">?</kbd> for help</span>
        </div>
      </footer>
    </main>
  );
}
