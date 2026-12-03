"use client";

import { CalendarIcon } from "@/app/_components/icons";
import { PriorityIcon, StatusIcon } from "@/app/_components/icons";
import { PRIORITY_LABEL, PRIORITY_OPTIONS, STATUS_LABEL, STATUS_OPTIONS } from "@/app/_components/issue-options";
import { Avatar, BaryonAvatar, Menu, ProjectTile, UnassignedAvatar, cx } from "@/app/_components/ui";
import { isIssueOverdue, type Priority, type Project, type Status, type User } from "@/lib/vector-domain";

// Pickers shared by the issue page and the create modal. `variant="chip"`
// draws the bordered button the create modal uses; "row" is the full-width
// row of the issue page's properties panel.
type Variant = "chip" | "row";

const triggerFor = (variant: Variant) =>
  variant === "chip"
    ? "h-[26px] bg-overlay px-2 text-xs font-medium text-soft"
    : "h-8 w-full px-2 text-[13px] text-ink-2";

export function StatusMenu({ value, onChange, variant = "row", disabled }: { value: Status; onChange: (s: Status) => void; variant?: Variant; disabled?: boolean }) {
  return (
    <Menu
      label="Change status"
      value={value}
      onSelect={onChange}
      disabled={disabled}
      triggerClassName={triggerFor(variant)}
      options={STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label, icon: <StatusIcon status={o.value} />, hint: o.key.toUpperCase() }))}
    >
      <StatusIcon status={value} size={variant === "chip" ? 13 : 14} />
      <span className="truncate">{STATUS_LABEL[value]}</span>
    </Menu>
  );
}

export function PriorityMenu({ value, onChange, variant = "row", disabled }: { value: Priority; onChange: (p: Priority) => void; variant?: Variant; disabled?: boolean }) {
  return (
    <Menu
      label="Change priority"
      value={value}
      onSelect={onChange}
      disabled={disabled}
      triggerClassName={triggerFor(variant)}
      options={PRIORITY_OPTIONS.map((o) => ({ value: o.value, label: o.label, icon: <PriorityIcon priority={o.value} size={14} />, hint: o.key.toUpperCase() }))}
    >
      <PriorityIcon priority={value} size={variant === "chip" ? 13 : 14} />
      <span className="truncate">{PRIORITY_LABEL[value]}</span>
    </Menu>
  );
}

const UNASSIGNED = "__none";
const BARYON = "__baryon";

export function AssigneeMenu({
  value,
  users,
  onChange,
  onBaryon,
  baryonActive,
  variant = "row",
  disabled,
}: {
  value: string | null;
  users: User[];
  onChange: (userId: string | null) => void;
  onBaryon?: () => void;
  baryonActive?: boolean;
  variant?: Variant;
  disabled?: boolean;
}) {
  const current = users.find((user) => user.id === value);
  const options = [
    { value: UNASSIGNED, label: "No assignee", icon: <UnassignedAvatar size={16} /> },
    ...(onBaryon ? [{ value: BARYON, label: "Baryon", icon: <BaryonAvatar size={16} />, hint: "B" }] : []),
    ...users.map((user) => ({ value: user.id, label: user.name, icon: <Avatar name={user.name} size={16} /> })),
  ];
  return (
    <Menu
      label="Assign to"
      searchable
      disabled={disabled}
      value={baryonActive ? BARYON : value ?? UNASSIGNED}
      onSelect={(next) => {
        if (next === BARYON) onBaryon?.();
        else onChange(next === UNASSIGNED ? null : next);
      }}
      triggerClassName={triggerFor(variant)}
      options={options}
    >
      {baryonActive ? (
        <>
          <BaryonAvatar size={16} />
          <span className="truncate">Baryon{current ? `, for ${current.name}` : ""}</span>
        </>
      ) : current ? (
        <>
          <Avatar name={current.name} size={16} />
          <span className="truncate">{current.name}</span>
        </>
      ) : (
        <>
          <UnassignedAvatar size={16} />
          <span className="truncate text-muted">Assignee</span>
        </>
      )}
    </Menu>
  );
}

export function ProjectMenu({ value, projects, onChange, variant = "row" }: { value: string; projects: Project[]; onChange: (id: string) => void; variant?: Variant }) {
  const current = projects.find((p) => p.id === value);
  return (
    <Menu
      label="Move to project"
      value={value}
      onSelect={onChange}
      triggerClassName={triggerFor(variant)}
      options={projects.map((p) => ({ value: p.id, label: p.name, icon: <ProjectTile projectId={p.id} size={14} /> }))}
    >
      <ProjectTile projectId={value} size={variant === "chip" ? 14 : 16} />
      <span className="truncate">{current?.name ?? value}</span>
    </Menu>
  );
}

export function DueDatePicker({
  value,
  status,
  onChange,
  variant = "row",
  disabled,
}: {
  value: string | null;
  status?: Status;
  onChange: (date: string | null) => void;
  variant?: Variant;
  disabled?: boolean;
}) {
  const overdue = value && status ? isIssueOverdue(value, status) : false;
  const label = value
    ? new Date(value.length === 10 ? `${value}T00:00:00` : value).toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : "Due date";
  return (
    <label
      className={cx(
        "relative inline-flex min-w-0 cursor-pointer items-center gap-2 rounded-md transition-colors hover:bg-hover",
        triggerFor(variant),
        !value && "text-muted",
        overdue && "text-danger-ink",
        disabled && "pointer-events-none opacity-60"
      )}
    >
      <CalendarIcon size={variant === "chip" ? 13 : 14} />
      <span className="truncate">{value ? `${overdue ? "Overdue · " : "Due "}${label}` : label}</span>
      <input
        type="date"
        aria-label="Due date"
        disabled={disabled}
        value={value?.slice(0, 10) ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
        className="absolute inset-0 cursor-pointer opacity-0 [color-scheme:dark]"
      />
    </label>
  );
}
