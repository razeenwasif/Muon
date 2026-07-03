import type { Dispatch, SetStateAction } from "react";
import type { Issue, IssueUpdateField, Priority, Status, User } from "@/lib/vector-domain";

export type GitSyncLog = {
  branches: string[];
  recentCommits: string[];
  updatesSynced: { issueId: string; prevStatus: string; newStatus: string; reason: string }[];
};

export type NewIssueDraft = {
  title: string;
  description: string;
  projectId: string;
  assigneeId: string;
  priority: Priority;
  status: Status;
  // yyyy-mm-dd from the date input; "" means no due date.
  dueDate: string;
};

export type AuthSession = {
  user: User | null;
};

export type LoginDraft = {
  email: string;
  password: string;
};

export type FilterTab = "all" | "assigned" | "my-active";

export type PendingShortcut = "status" | "priority" | null;

export type IssueDraftSetter = Dispatch<SetStateAction<NewIssueDraft>>;

export type IssueFieldUpdater = (
  id: string,
  field: IssueUpdateField,
  value: string | null
) => Promise<void>;

export type IssueDeleter = (id: string) => Promise<void>;

export type IssueSelector = (id: string | null) => void;

export type ActiveIssueState = {
  selectedIssueId: string | null;
  activeIssue: Issue | undefined;
};
