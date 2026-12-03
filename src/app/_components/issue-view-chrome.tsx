"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { BoardIcon, CalendarIcon, CloseIcon, FilterIcon, ListIcon, PriorityIcon, SearchIcon, StatusIcon } from "@/app/_components/icons";
import { PRIORITY_LABEL, PRIORITY_OPTIONS, STATUS_LABEL, STATUS_OPTIONS } from "@/app/_components/issue-options";
import { Menu, PageHeader, ProjectTile, cx } from "@/app/_components/ui";
import { FOCUS_SEARCH_EVENT } from "@/app/_hooks/use-hotkeys";
import { useWorkspace } from "@/app/_components/workspace-provider";
import { STATUS, type DueFilter, type Priority, type Status } from "@/lib/vector-domain";

// Header and filter bar shared by the list and the board.

export function IssueViewHeader({ layout }: { layout: "list" | "board" }) {
  const { issueList, workspace, auth } = useWorkspace();
  const project = workspace.projects.find((p) => p.id === issueList.selectedProjectId);
  const title = issueList.activeFilterTab !== "all" ? (auth.currentUser ? "My issues" : "Assigned") : project?.name ?? "All issues";

  const tab = issueList.selectedStatus === STATUS.IN_PROGRESS ? "active" : issueList.selectedStatus === STATUS.BACKLOG ? "backlog" : issueList.selectedStatus ? "custom" : "all";
  const tabs: Array<{ id: string; label: string; status: Status | null }> = [
    { id: "all", label: issueList.activeFilterTab !== "all" ? "Assigned" : "All issues", status: null },
    { id: "active", label: "Active", status: STATUS.IN_PROGRESS },
    { id: "backlog", label: "Backlog", status: STATUS.BACKLOG },
  ];

  return (
    <PageHeader>
      <span className="mr-2 flex items-center gap-2 font-medium text-ink">
        {project ? <ProjectTile projectId={project.id} /> : null}
        {title}
      </span>
      {tabs.map((t) => (
        <button
          type="button"
          key={t.id}
          onClick={() => issueList.setSelectedStatus(t.status)}
          className={cx(
            "inline-flex h-6 cursor-pointer items-center rounded-md border px-2.5 text-xs font-medium transition-colors",
            tab === t.id ? "border-transparent bg-overlay text-ink" : "border-transparent text-muted hover:text-ink"
          )}
        >
          {t.label}
        </button>
      ))}
      <span className="flex-1" />
      <div role="group" aria-label="Layout" className="flex rounded-[7px] border border-transparent bg-raised p-0.5">
        <Link
          href="/"
          aria-label="List layout"
          aria-current={layout === "list" ? "page" : undefined}
          className={cx("flex h-[22px] w-[26px] items-center justify-center rounded-[5px]", layout === "list" ? "bg-[#26282d] text-ink" : "text-faint hover:text-ink")}
        >
          <ListIcon size={14} />
        </Link>
        <Link
          href="/board"
          aria-label="Board layout"
          aria-current={layout === "board" ? "page" : undefined}
          className={cx("flex h-[22px] w-[26px] items-center justify-center rounded-[5px]", layout === "board" ? "bg-[#26282d] text-ink" : "text-faint hover:text-ink")}
        >
          <BoardIcon size={14} />
        </Link>
      </div>
    </PageHeader>
  );
}

function FilterChip({ label, value, icon, onClear }: { label: string; value: string; icon?: React.ReactNode; onClear: () => void }) {
  return (
    <span className="inline-flex h-6 items-center overflow-hidden rounded-md bg-overlay text-xs">
      <span className="border-r border-line-strong px-2 leading-[22px] text-muted">{label}</span>
      <span className="flex items-center gap-1.5 border-r border-line-strong px-2 leading-[22px] text-ink-2">{icon}{value}</span>
      <button type="button" aria-label={`Remove ${label} filter`} onClick={onClear} className="flex h-[22px] w-[22px] cursor-pointer items-center justify-center text-faint hover:text-ink">
        <CloseIcon size={10} />
      </button>
    </span>
  );
}

const DUE_LABEL: Record<DueFilter, string> = { any: "Any", overdue: "Overdue", soon: "Due within 7 days" };

export function IssueFilterBar() {
  const { issueList, workspace, savedViews } = useWorkspace();
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const focus = () => searchRef.current?.focus();
    window.addEventListener(FOCUS_SEARCH_EVENT, focus);
    return () => window.removeEventListener(FOCUS_SEARCH_EVENT, focus);
  }, []);

  const project = workspace.projects.find((p) => p.id === issueList.selectedProjectId);
  const hasFilters = Boolean(issueList.selectedProjectId || issueList.selectedStatus || issueList.selectedPriority || issueList.searchQuery || issueList.dueFilter !== "any");

  const saveView = () => {
    const name = prompt("Name this view:");
    if (!name?.trim()) return;
    savedViews.saveView(name, {
      projectId: issueList.selectedProjectId,
      status: issueList.selectedStatus,
      priority: issueList.selectedPriority,
      query: issueList.searchQuery,
      due: issueList.dueFilter,
      tab: issueList.activeFilterTab,
    });
  };

  type FilterKey = `status:${Status}` | `priority:${Priority}` | `due:${DueFilter}` | `project:${string}`;
  const filterOptions: Array<{ value: FilterKey; label: string; icon?: React.ReactNode }> = [
    ...STATUS_OPTIONS.map((o) => ({ value: `status:${o.value}` as FilterKey, label: `Status: ${o.label}`, icon: <StatusIcon status={o.value} /> })),
    ...PRIORITY_OPTIONS.map((o) => ({ value: `priority:${o.value}` as FilterKey, label: `Priority: ${o.label}`, icon: <PriorityIcon priority={o.value} size={14} /> })),
    { value: "due:overdue", label: "Due: Overdue", icon: <CalendarIcon size={14} /> },
    { value: "due:soon", label: "Due: Within 7 days", icon: <CalendarIcon size={14} /> },
    ...workspace.projects.map((p) => ({ value: `project:${p.id}` as FilterKey, label: `Project: ${p.name}`, icon: <ProjectTile projectId={p.id} size={14} /> })),
  ];

  const applyFilter = (key: FilterKey) => {
    const [kind, value] = key.split(":") as [string, string];
    if (kind === "status") issueList.setSelectedStatus(value as Status);
    if (kind === "priority") issueList.setSelectedPriority(value as Priority);
    if (kind === "due") issueList.setDueFilter(value as DueFilter);
    if (kind === "project") issueList.setSelectedProjectId(value);
  };

  return (
    <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-2 border-b border-line px-3 py-1.5 pl-4">
      <Menu label="Add filter" searchable options={filterOptions} onSelect={applyFilter} triggerClassName="h-6 px-2 text-xs font-medium text-muted">
        <FilterIcon size={14} />
        Filter
      </Menu>
      {issueList.selectedStatus && (
        <FilterChip label="Status" value={STATUS_LABEL[issueList.selectedStatus]} icon={<StatusIcon status={issueList.selectedStatus} size={12} />} onClear={() => issueList.setSelectedStatus(null)} />
      )}
      {issueList.selectedPriority && (
        <FilterChip label="Priority" value={PRIORITY_LABEL[issueList.selectedPriority]} icon={<PriorityIcon priority={issueList.selectedPriority} size={12} />} onClear={() => issueList.setSelectedPriority(null)} />
      )}
      {issueList.dueFilter !== "any" && <FilterChip label="Due" value={DUE_LABEL[issueList.dueFilter]} onClear={() => issueList.setDueFilter("any")} />}
      {project && <FilterChip label="Project" value={project.name} icon={<ProjectTile projectId={project.id} size={12} />} onClear={() => issueList.setSelectedProjectId(null)} />}
      {hasFilters && (
        <>
          <button type="button" onClick={saveView} className="h-6 cursor-pointer rounded-md px-2 text-xs font-medium text-muted hover:bg-hover hover:text-ink">Save view</button>
          <button type="button" onClick={issueList.resetFilters} className="h-6 cursor-pointer rounded-md px-2 text-xs font-medium text-faint hover:bg-hover hover:text-ink">Clear</button>
        </>
      )}
      <span className="flex-1" />
      <label className="flex h-6 w-56 max-w-full items-center gap-2 rounded-md border border-line-strong bg-raised px-2 focus-within:border-transparent">
        <SearchIcon size={13} className="text-faint" />
        <input
          ref={searchRef}
          value={issueList.searchQuery}
          onChange={(event) => issueList.setSearchQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              issueList.setSearchQuery("");
              event.currentTarget.blur();
            }
          }}
          placeholder="Search issues"
          aria-label="Search issues"
          className="min-w-0 flex-1 bg-transparent text-xs text-ink placeholder:text-ghost focus:outline-none"
        />
        {!issueList.searchQuery && <span className="kbd">/</span>}
      </label>
    </div>
  );
}
