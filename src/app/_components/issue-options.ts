import { PRIORITY, STATUS, type Priority, type Status } from "@/lib/vector-domain";

export const STATUS_OPTIONS: Array<{ value: Status; label: string; key: string }> = [
  { value: STATUS.BACKLOG, label: "Backlog", key: "b" },
  { value: STATUS.TODO, label: "Todo", key: "t" },
  { value: STATUS.IN_PROGRESS, label: "In Progress", key: "i" },
  { value: STATUS.DONE, label: "Done", key: "d" },
  { value: STATUS.CANCELED, label: "Canceled", key: "x" },
];

export const PRIORITY_OPTIONS: Array<{ value: Priority; label: string; key: string }> = [
  { value: PRIORITY.NO_PRIORITY, label: "No priority", key: "n" },
  { value: PRIORITY.URGENT, label: "Urgent", key: "u" },
  { value: PRIORITY.HIGH, label: "High", key: "h" },
  { value: PRIORITY.MEDIUM, label: "Medium", key: "m" },
  { value: PRIORITY.LOW, label: "Low", key: "l" },
];

export const STATUS_LABEL = Object.fromEntries(STATUS_OPTIONS.map((o) => [o.value, o.label])) as Record<Status, string>;
export const PRIORITY_LABEL = Object.fromEntries(PRIORITY_OPTIONS.map((o) => [o.value, o.label])) as Record<Priority, string>;

// List order puts active work first, like Linear; the board reads left to right.
export const STATUS_GROUP_ORDER: Status[] = [STATUS.IN_PROGRESS, STATUS.TODO, STATUS.BACKLOG, STATUS.DONE, STATUS.CANCELED];
export const BOARD_ORDER: Status[] = [STATUS.BACKLOG, STATUS.TODO, STATUS.IN_PROGRESS, STATUS.DONE];

export const formatShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export const formatRelative = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diff / 60_000);
  if (Math.abs(minutes) < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return formatShortDate(iso);
};
