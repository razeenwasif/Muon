"use client";

import type { GitSyncLog } from "@/app/_components/dashboard-types";
import { CloseIcon } from "@/app/_components/icons";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/app/_components/issue-options";
import { IconButton, Modal } from "@/app/_components/ui";
import type { IssueStats, Priority, Status } from "@/lib/vector-domain";

function DialogHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4 pl-5">
      <span className="text-[13px] font-semibold">{title}</span>
      <IconButton label="Close" onClick={onClose}><CloseIcon size={14} /></IconButton>
    </div>
  );
}

const SHORTCUT_GROUPS: Array<{ title: string; rows: Array<{ label: string; keys: string[] }> }> = [
  {
    title: "General",
    rows: [
      { label: "Command menu", keys: ["⌘", "K"] },
      { label: "Create issue", keys: ["C"] },
      { label: "Search issues", keys: ["/"] },
      { label: "Keyboard shortcuts", keys: ["?"] },
    ],
  },
  {
    title: "Go to",
    rows: [
      { label: "Needs you", keys: ["G", "I"] },
      { label: "My issues", keys: ["G", "M"] },
      { label: "All issues", keys: ["G", "A"] },
      { label: "Board", keys: ["G", "B"] },
      { label: "Baryon sessions", keys: ["G", "S"] },
      { label: "Pull requests", keys: ["G", "P"] },
      { label: "Plans", keys: ["G", "L"] },
    ],
  },
  {
    title: "Issues",
    rows: [
      { label: "Move down / up", keys: ["J", "K"] },
      { label: "Open issue", keys: ["↵"] },
      { label: "Set status", keys: ["S", "then B T I D X"] },
      { label: "Set priority", keys: ["P", "then U H M L N"] },
      { label: "Assign to me", keys: ["I"] },
      { label: "Send to Baryon", keys: ["B"] },
      { label: "Back to the list", keys: ["Esc"] },
    ],
  },
  {
    title: "Needs you",
    rows: [
      { label: "Allow (then Touch ID in Baryon)", keys: ["A"] },
      { label: "Don't allow", keys: ["D"] },
      { label: "Mark done", keys: ["E"] },
    ],
  },
];

export function ShortcutsModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal label="Keyboard shortcuts" onClose={onClose} width={720} top={80}>
      <DialogHeader title="Keyboard shortcuts" onClose={onClose} />
      <div className="grid grid-cols-1 gap-x-8 gap-y-5 overflow-y-auto p-5 sm:grid-cols-2">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title}>
            <h3 className="mb-1 text-xs font-medium text-faint">{group.title}</h3>
            {group.rows.map((row) => (
              <div key={row.label} className="flex h-8 items-center justify-between gap-4 border-b border-line-soft">
                <span className="text-[13px] text-soft">{row.label}</span>
                <span className="flex shrink-0 items-center gap-1">
                  {row.keys.map((key) =>
                    key.startsWith("then") ? (
                      <span key={key} className="text-[11px] text-faint">{key}</span>
                    ) : (
                      <span key={key} className="kbd">{key}</span>
                    )
                  )}
                </span>
              </div>
            ))}
          </section>
        ))}
      </div>
    </Modal>
  );
}

const STATUS_BAR: Record<Status, string> = {
  BACKLOG: "var(--color-status-backlog)",
  TODO: "var(--color-status-todo)",
  IN_PROGRESS: "var(--color-status-progress)",
  DONE: "var(--color-status-done)",
  CANCELED: "var(--color-status-canceled)",
};
const PRIORITY_BAR: Record<Priority, string> = {
  URGENT: "var(--color-urgent)",
  HIGH: "#c8ccd2",
  MEDIUM: "#9a9ea6",
  LOW: "#6b6f76",
  NO_PRIORITY: "#3a3c42",
};

function Distribution<K extends string>({ title, order, counts, colors }: {
  title: string;
  order: Array<{ value: K; label: string }>;
  counts: Record<K, number>;
  colors: Record<K, string>;
}) {
  const max = Math.max(1, ...order.map((entry) => counts[entry.value]));
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-faint">{title}</h3>
      {order.map((entry) => (
        <div key={entry.value} className="flex items-center gap-3 text-xs">
          <span className="w-20 shrink-0 text-soft">{entry.label}</span>
          <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-overlay">
            <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(counts[entry.value] / max) * 100}%`, background: colors[entry.value] }} />
          </span>
          <span className="w-8 shrink-0 text-right tabular-nums text-soft">{counts[entry.value]}</span>
        </div>
      ))}
    </section>
  );
}

export function StatsModal({ stats, onClose }: { stats: IssueStats; onClose: () => void }) {
  const tiles = [
    { label: "Issues", value: stats.totals.issues },
    { label: "Overdue", value: stats.overdue, danger: stats.overdue > 0 },
    { label: "Events · 7 days", value: stats.activityLast7Days },
  ];
  return (
    <Modal label="Workspace stats" onClose={onClose} width={520}>
      <DialogHeader title="Workspace stats" onClose={onClose} />
      <div className="flex flex-col gap-5 overflow-y-auto p-5">
        <div className="grid grid-cols-3 gap-3">
          {tiles.map((tile) => (
            <div key={tile.label} className="rounded-lg border border-line bg-surface px-4 py-3">
              <div className={`text-xl font-semibold tabular-nums ${tile.danger ? "text-danger-ink" : "text-ink"}`}>{tile.value}</div>
              <div className="mt-0.5 text-xs text-faint">{tile.label}</div>
            </div>
          ))}
        </div>
        <Distribution title="By status" order={STATUS_OPTIONS} counts={stats.byStatus} colors={STATUS_BAR} />
        <Distribution title="By priority" order={PRIORITY_OPTIONS} counts={stats.byPriority} colors={PRIORITY_BAR} />
        <p className="text-xs text-faint">
          {stats.totals.projects} projects · {stats.totals.users} members · as of {new Date(stats.generatedAt).toLocaleTimeString()}
        </p>
      </div>
    </Modal>
  );
}

export function GitSyncPanel({ log, onClose }: { log: GitSyncLog; onClose: () => void }) {
  return (
    <Modal label="Git sync" onClose={onClose} width={640}>
      <DialogHeader title="Git sync" onClose={onClose} />
      <div className="flex flex-col gap-4 overflow-y-auto p-5 text-[13px]">
        <p className="text-soft">
          Looked at {log.branches.length} branches and {log.recentCommits.length} recent commits.
        </p>
        {log.updatesSynced.length === 0 ? (
          <p className="text-faint">Everything is in sync. No status changes.</p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {log.updatesSynced.map((update, index) => (
              <div key={index} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-xs">
                <span>
                  <span className="text-ink">{update.issueId}</span>{" "}
                  <span className="text-faint">{update.prevStatus} → </span>
                  <span className="text-ok-ink">{update.newStatus}</span>
                </span>
                <span className="text-faint">{update.reason}</span>
              </div>
            ))}
          </div>
        )}
        {log.branches.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {log.branches.map((branch) => (
              <span key={branch} className="rounded border border-line-strong px-2 py-0.5 font-mono text-[11px] text-muted">{branch}</span>
            ))}
          </div>
        )}
        <div className="max-h-40 overflow-y-auto rounded-lg border border-line bg-surface p-3 font-mono text-[11px] leading-relaxed text-faint">
          {log.recentCommits.map((commit, index) => <div key={index} className="truncate">{commit}</div>)}
        </div>
      </div>
    </Modal>
  );
}
