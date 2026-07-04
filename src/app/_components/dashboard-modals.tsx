import type { FormEvent } from "react";
import type { GitSyncLog, IssueDraftSetter, NewIssueDraft } from "@/app/_components/dashboard-types";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/app/_components/issue-options";
import type { IssueStats, Priority, Project, Status, User } from "@/lib/vector-domain";

type CreateIssueModalProps = {
  draft: NewIssueDraft;
  projects: Project[];
  users: User[];
  onDraftChange: IssueDraftSetter;
  onSubmit: (event: FormEvent) => void;
  onClose: () => void;
};

type KeyboardShortcutsModalProps = {
  onClose: () => void;
};

type GitSyncPanelProps = {
  log: GitSyncLog;
  onClose: () => void;
};

const FIELD_LABEL_CLASS =
  "mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint";
const FIELD_INPUT_CLASS =
  "w-full rounded-md border border-line bg-raised px-3 py-2 text-[13px] text-ink placeholder:text-ghost transition-colors hover:border-line-strong focus:border-accent/50 focus:outline-none";
const FIELD_SELECT_CLASS =
  "w-full cursor-pointer rounded-md border border-line bg-raised px-3 py-2 text-xs text-dim transition-colors hover:border-line-strong hover:text-ink focus:outline-none";

function ModalShell({
  title,
  onClose,
  children,
  wide,
}: {
  title: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="animate-fade-in fixed inset-0 z-45 flex items-center justify-center bg-canvas/70 p-4 backdrop-blur-sm"
      // The global shortcut handler ignores Escape while an input is focused,
      // so the modal must close itself when Escape bubbles up from a field.
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div
        className={`animate-rise w-full overflow-hidden rounded-xl border border-line bg-surface shadow-2xl shadow-black/60 ${
          wide ? "max-w-2xl" : "max-w-lg"
        } max-h-[calc(100dvh-2rem)] overflow-y-auto`}
      >
        <div className="flex h-12 items-center justify-between border-b border-line bg-canvas/40 px-5">
          <span className="text-[13px] font-semibold">{title}</span>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-faint transition-colors hover:text-ink"
          >
            <span className="kbd">esc</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CreateIssueModal({
  draft,
  projects,
  users,
  onDraftChange,
  onSubmit,
  onClose,
}: CreateIssueModalProps) {
  return (
    <ModalShell title="New Issue" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4 p-5">
        <div>
          <label className={FIELD_LABEL_CLASS}>Title *</label>
          <input
            type="text"
            required
            autoFocus
            value={draft.title}
            onChange={(e) => onDraftChange(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Task title or user story summary…"
            className={FIELD_INPUT_CLASS}
          />
        </div>

        <div>
          <label className={FIELD_LABEL_CLASS}>Description</label>
          <textarea
            value={draft.description}
            onChange={(e) => onDraftChange(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Details, acceptance criteria, branch requirements…"
            className={`${FIELD_INPUT_CLASS} min-h-[90px] resize-none`}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={FIELD_LABEL_CLASS}>Project *</label>
            <select
              value={draft.projectId}
              onChange={(e) => onDraftChange(prev => ({ ...prev, projectId: e.target.value }))}
              className={FIELD_SELECT_CLASS}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>Assignee</label>
            <select
              value={draft.assigneeId}
              onChange={(e) => onDraftChange(prev => ({ ...prev, assigneeId: e.target.value }))}
              className={FIELD_SELECT_CLASS}
            >
              <option value="">Unassigned</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>{user.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={FIELD_LABEL_CLASS}>Priority</label>
            <select
              value={draft.priority}
              onChange={(e) => onDraftChange(prev => ({ ...prev, priority: e.target.value as Priority }))}
              className={FIELD_SELECT_CLASS}
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={FIELD_LABEL_CLASS}>Status</label>
            <select
              value={draft.status}
              onChange={(e) => onDraftChange(prev => ({ ...prev, status: e.target.value as Status }))}
              className={FIELD_SELECT_CLASS}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={FIELD_LABEL_CLASS}>Due Date</label>
          <input
            type="date"
            value={draft.dueDate}
            onChange={(e) => onDraftChange(prev => ({ ...prev, dueDate: e.target.value }))}
            className={`${FIELD_SELECT_CLASS} font-mono [color-scheme:dark]`}
          />
        </div>

        <div className="flex justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-line px-3.5 py-2 text-xs font-medium text-dim transition-colors hover:border-line-strong hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90"
          >
            Create Issue
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ShortcutRow({ label, keys, note }: { label: string; keys: string[]; note?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line/60 py-1.5">
      <span className="text-xs text-dim">
        {label}
        {note && <span className="ml-1.5 text-[10px] text-faint">{note}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-1">
        {keys.map((key, index) => (
          <span key={index} className="kbd">{key}</span>
        ))}
      </span>
    </div>
  );
}

export function KeyboardShortcutsModal({ onClose }: KeyboardShortcutsModalProps) {
  return (
    <ModalShell title="Keyboard Shortcuts" onClose={onClose}>
      <div className="space-y-5 p-5 text-xs">
        <div>
          <h4 className="mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Navigation
          </h4>
          <ShortcutRow label="Move down issue list" keys={["j", "↓"]} />
          <ShortcutRow label="Move up issue list" keys={["k", "↑"]} />
          <ShortcutRow label="Open focused issue" keys={["↵", "o"]} />
          <ShortcutRow label="Close drawer / modal" keys={["esc", "⌫"]} />
          <ShortcutRow label="Focus search" keys={["/"]} />
        </div>

        <div>
          <h4 className="mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Issue Actions
          </h4>
          <ShortcutRow label="Create new issue" keys={["c", "n"]} />
          <ShortcutRow
            label="Change status"
            note="then b · t · i · d · c"
            keys={["s"]}
          />
          <ShortcutRow
            label="Change priority"
            note="then u · h · m · l · n"
            keys={["p"]}
          />
        </div>

        <p className="text-center text-[10px] text-ghost">
          Shortcuts pause while an input or textarea is focused.
        </p>
      </div>
    </ModalShell>
  );
}

// Token color per state; identity is never color-alone — every distribution
// row carries its label and count as text.
const STATUS_BAR_TINTS: Record<Status, string> = {
  BACKLOG: "bg-status-backlog",
  TODO: "bg-status-todo",
  IN_PROGRESS: "bg-status-progress",
  DONE: "bg-status-done",
  CANCELED: "bg-status-canceled",
};

const PRIORITY_BAR_TINTS: Record<Priority, string> = {
  URGENT: "bg-status-canceled",
  HIGH: "bg-status-progress",
  MEDIUM: "bg-status-todo",
  LOW: "bg-status-backlog",
  NO_PRIORITY: "bg-ghost",
};

function StatTile({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="flex-1 rounded-lg border border-line bg-raised px-4 py-3">
      <div className={`font-mono text-xl font-semibold tabular-nums ${danger && value > 0 ? "text-danger" : "text-ink"}`}>
        {value}
      </div>
      <div className="mt-0.5 text-[11px] text-faint">{label}</div>
    </div>
  );
}

function DistributionSection<K extends string>({
  title,
  order,
  counts,
  tints,
}: {
  title: string;
  order: Array<{ value: K; label: string }>;
  counts: Record<K, number>;
  tints: Record<K, string>;
}) {
  const max = Math.max(1, ...order.map((entry) => counts[entry.value]));
  return (
    <div className="space-y-2">
      <h4 className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
        {title}
      </h4>
      <div className="space-y-1.5">
        {order.map((entry) => {
          const count = counts[entry.value];
          return (
            <div
              key={entry.value}
              title={`${entry.label}: ${count}`}
              className="flex items-center gap-3 text-xs"
            >
              <span className="w-20 shrink-0 text-dim">{entry.label}</span>
              <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-canvas/60">
                <span
                  className={`absolute inset-y-0 left-0 rounded-full ${tints[entry.value]}`}
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </span>
              <span className="w-8 shrink-0 text-right font-mono tabular-nums text-dim">{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StatsPanel({ stats, onClose }: { stats: IssueStats; onClose: () => void }) {
  return (
    <ModalShell title="Workspace Stats" onClose={onClose}>
      <div className="space-y-5 p-5">
        <div className="flex gap-3">
          <StatTile label="Issues" value={stats.totals.issues} />
          <StatTile label="Overdue" value={stats.overdue} danger />
          <StatTile label="Events · 7d" value={stats.activityLast7Days} />
        </div>

        <DistributionSection
          title="By Status"
          order={STATUS_OPTIONS}
          counts={stats.byStatus}
          tints={STATUS_BAR_TINTS}
        />

        <DistributionSection
          title="By Priority"
          order={PRIORITY_OPTIONS}
          counts={stats.byPriority}
          tints={PRIORITY_BAR_TINTS}
        />

        <div className="flex items-center justify-between border-t border-line pt-3 font-mono text-[10px] text-ghost">
          <span>
            {stats.totals.projects} projects · {stats.totals.users} members
          </span>
          <span>as of {new Date(stats.generatedAt).toLocaleTimeString()}</span>
        </div>
      </div>
    </ModalShell>
  );
}

export function GitSyncPanel({ log, onClose }: GitSyncPanelProps) {
  return (
    <ModalShell
      wide
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-status-done" />
          Git Sync
        </span>
      }
    >
      <div className="max-h-[500px] space-y-4 overflow-y-auto p-5">
        <div className="space-y-2 rounded-lg border border-line bg-raised p-4">
          <h4 className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Summary
          </h4>
          <p className="text-xs leading-relaxed text-dim">
            Inspected the local repository: <strong className="text-ink">{log.branches.length}</strong>{" "}
            branches, <strong className="text-ink">{log.recentCommits.length}</strong> recent commits scanned.
          </p>
          {log.updatesSynced.length === 0 ? (
            <p className="text-xs italic text-faint">Everything is in sync — no status changes detected.</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              <p className="text-xs font-medium text-status-done">Auto-transitioned issues</p>
              {log.updatesSynced.map((update, index) => (
                <div
                  key={index}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-canvas/60 p-2 font-mono text-[11px]"
                >
                  <span>
                    <span className="text-ink">{update.issueId}</span>{" "}
                    <span className="text-status-canceled">{update.prevStatus}</span>
                    <span className="text-faint"> → </span>
                    <span className="text-status-done">{update.newStatus}</span>
                  </span>
                  <span className="text-[10px] text-faint">{update.reason}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h4 className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Local Branches
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {log.branches.map((branch, index) => (
              <span
                key={index}
                className="rounded border border-line bg-raised px-2 py-0.5 font-mono text-[10px] text-dim"
              >
                {branch}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Recent Commits
          </h4>
          <div className="max-h-[150px] space-y-1 overflow-y-auto rounded-lg border border-line bg-canvas/60 p-3 font-mono text-[10px] leading-relaxed text-faint">
            {log.recentCommits.map((commit, index) => (
              <div key={index} className="truncate">{commit}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end border-t border-line bg-canvas/40 px-5 py-3.5">
        <button
          onClick={onClose}
          className="rounded-md bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90"
        >
          Close
        </button>
      </div>
    </ModalShell>
  );
}
