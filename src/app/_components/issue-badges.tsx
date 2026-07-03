import { PRIORITY, STATUS, isIssueOverdue, type Priority, type Status } from "@/lib/vector-domain";

export function StatusBadge({ status }: { status: Status }) {
  const statusMap: Record<Status, { label: string; color: string; bg: string }> = {
    [STATUS.BACKLOG]: { label: "Backlog", color: "bg-gray-400", bg: "bg-gray-400/10 text-gray-400" },
    [STATUS.TODO]: { label: "Todo", color: "bg-sky-400", bg: "bg-sky-400/10 text-sky-400" },
    [STATUS.IN_PROGRESS]: { label: "In Progress", color: "bg-amber-400", bg: "bg-amber-400/10 text-amber-400" },
    [STATUS.DONE]: { label: "Done", color: "bg-emerald-400", bg: "bg-emerald-400/10 text-emerald-400" },
    [STATUS.CANCELED]: { label: "Canceled", color: "bg-rose-400", bg: "bg-rose-400/10 text-rose-400" },
  };

  const config = statusMap[status];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border border-current/10 ${config.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.color} mr-1.5`} />
      {config.label}
    </span>
  );
}

export function DueDateBadge({ dueDate, status }: { dueDate: string | null; status: Status }) {
  if (!dueDate) return null;

  const overdue = isIssueOverdue(dueDate, status);
  const styles = overdue
    ? "text-rose-400 bg-rose-400/10 border-rose-400/20"
    : "text-gray-400 bg-gray-800/40 border-gray-700/30";

  return (
    <span
      title={overdue ? "Overdue" : "Due date"}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border font-mono ${styles}`}
    >
      <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      {dueDate.slice(0, 10)}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const priorityMap: Record<Priority, { label: string; color: string; border: string }> = {
    [PRIORITY.URGENT]: { label: "Urgent", color: "text-rose-400 bg-rose-400/10", border: "border-rose-400/20" },
    [PRIORITY.HIGH]: { label: "High", color: "text-orange-400 bg-orange-400/10", border: "border-orange-400/20" },
    [PRIORITY.MEDIUM]: { label: "Medium", color: "text-amber-300 bg-amber-300/10", border: "border-amber-300/20" },
    [PRIORITY.LOW]: { label: "Low", color: "text-sky-400 bg-sky-400/10", border: "border-sky-400/20" },
    [PRIORITY.NO_PRIORITY]: { label: "No Priority", color: "text-gray-400 bg-gray-800/40", border: "border-gray-700/30" },
  };

  const config = priorityMap[priority];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${config.color} ${config.border}`}>
      {config.label}
    </span>
  );
}
