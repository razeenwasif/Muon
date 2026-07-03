import { PRIORITY, STATUS, isIssueOverdue, type Priority, type Status } from "@/lib/vector-domain";

const STATUS_META: Record<Status, { label: string; dot: string; text: string }> = {
  [STATUS.BACKLOG]: { label: "Backlog", dot: "bg-status-backlog", text: "text-status-backlog" },
  [STATUS.TODO]: { label: "Todo", dot: "bg-status-todo", text: "text-status-todo" },
  [STATUS.IN_PROGRESS]: { label: "In Progress", dot: "bg-status-progress", text: "text-status-progress" },
  [STATUS.DONE]: { label: "Done", dot: "bg-status-done", text: "text-status-done" },
  [STATUS.CANCELED]: { label: "Canceled", dot: "bg-status-canceled", text: "text-status-canceled" },
};

export function StatusBadge({ status }: { status: Status }) {
  const meta = STATUS_META[status];
  return (
    <span className="inline-flex w-24 items-center gap-1.5 text-xs font-medium text-dim">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

const PRIORITY_META: Record<Priority, { label: string; level: number; text: string }> = {
  [PRIORITY.URGENT]: { label: "Urgent", level: 3, text: "text-status-canceled" },
  [PRIORITY.HIGH]: { label: "High", level: 3, text: "text-status-progress" },
  [PRIORITY.MEDIUM]: { label: "Medium", level: 2, text: "text-status-todo" },
  [PRIORITY.LOW]: { label: "Low", level: 1, text: "text-dim" },
  [PRIORITY.NO_PRIORITY]: { label: "None", level: 0, text: "text-faint" },
};

// Signal-bar glyph: three bars fill left to right with priority level.
// Urgent swaps to an exclamation tile so it reads at a glance.
function PriorityGlyph({ priority }: { priority: Priority }) {
  if (priority === PRIORITY.URGENT) {
    return (
      <svg className="h-3 w-3" viewBox="0 0 12 12" aria-hidden>
        <rect x="0.5" y="0.5" width="11" height="11" rx="2.5" fill="currentColor" opacity="0.18" />
        <path d="M6 2.8v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="6" cy="9.1" r="0.9" fill="currentColor" />
      </svg>
    );
  }

  const { level } = PRIORITY_META[priority];
  return (
    <svg className="h-3 w-3" viewBox="0 0 12 12" aria-hidden>
      {[0, 1, 2].map((bar) => (
        <rect
          key={bar}
          x={bar * 4 + 0.5}
          y={8 - bar * 3}
          width="3"
          height={3 + bar * 3}
          rx="1"
          fill="currentColor"
          opacity={level > bar ? 1 : 0.22}
        />
      ))}
    </svg>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span className={`inline-flex w-[4.75rem] items-center gap-1.5 text-xs font-medium ${meta.text}`}>
      <PriorityGlyph priority={priority} />
      {meta.label}
    </span>
  );
}

export function DueDateBadge({ dueDate, status }: { dueDate: string | null; status: Status }) {
  if (!dueDate) return null;

  const overdue = isIssueOverdue(dueDate, status);

  return (
    <span
      title={overdue ? "Overdue" : "Due date"}
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] ${
        overdue
          ? "border-danger/30 bg-danger/10 text-danger"
          : "border-line bg-raised text-faint"
      }`}
    >
      <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      {dueDate.slice(0, 10)}
    </span>
  );
}

export function GitBranchBadge({ branch }: { branch?: string | null }) {
  if (branch === null) return null;
  return (
    <span
      title={branch ?? undefined}
      className="inline-flex items-center gap-1 rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-[10px] text-faint"
    >
      <svg className="h-2.5 w-2.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
        <path d="M9.5 3.25a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25zm-6 0a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0zm8.25-.75a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zM4.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5z" />
      </svg>
      git
    </span>
  );
}
