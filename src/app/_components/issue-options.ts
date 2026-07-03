import { PRIORITY, STATUS, type Priority, type Status } from "@/lib/vector-domain";

export const STATUS_OPTIONS: Array<{ value: Status; label: string }> = [
  { value: STATUS.BACKLOG, label: "Backlog" },
  { value: STATUS.TODO, label: "Todo" },
  { value: STATUS.IN_PROGRESS, label: "In Progress" },
  { value: STATUS.DONE, label: "Done" },
  { value: STATUS.CANCELED, label: "Canceled" },
];

export const PRIORITY_OPTIONS: Array<{ value: Priority; label: string }> = [
  { value: PRIORITY.URGENT, label: "Urgent" },
  { value: PRIORITY.HIGH, label: "High" },
  { value: PRIORITY.MEDIUM, label: "Medium" },
  { value: PRIORITY.LOW, label: "Low" },
  { value: PRIORITY.NO_PRIORITY, label: "No Priority" },
];
