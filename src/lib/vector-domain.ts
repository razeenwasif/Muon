export const STATUS = {
  BACKLOG: "BACKLOG",
  TODO: "TODO",
  IN_PROGRESS: "IN_PROGRESS",
  DONE: "DONE",
  CANCELED: "CANCELED",
} as const;

export const PRIORITY = {
  URGENT: "URGENT",
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
  LOW: "LOW",
  NO_PRIORITY: "NO_PRIORITY",
} as const;

export const STATUSES = Object.values(STATUS);
export const PRIORITIES = Object.values(PRIORITY);

export type Status = (typeof STATUS)[keyof typeof STATUS];
export type Priority = (typeof PRIORITY)[keyof typeof PRIORITY];

export type ProjectCounts = {
  total: number;
  backlog: number;
  todo: number;
  in_progress: number;
  done: number;
  canceled: number;
};

export type User = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
};

export type ProjectSummary = {
  id: string;
  name: string;
  description: string | null;
};

export type Project = ProjectSummary & {
  counts: ProjectCounts;
};

export type Activity = {
  id: string;
  action: string;
  timestamp: string;
};

export type IssueComment = {
  id: string;
  issueId: string;
  body: string;
  createdAt: string;
  editedAt: string | null;
  authorId: string | null;
  author: User | null;
};

export type Issue = {
  id: string;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  gitBranch: string | null;
  createdAt: string;
  updatedAt: string;
  dueDate: string | null;
  projectId: string;
  project: ProjectSummary;
  assigneeId: string | null;
  assignee: User | null;
  creatorId: string | null;
  creator: User | null;
  activities: Activity[];
  comments: IssueComment[];
};

export type IssueListQuery = {
  projectId?: string;
  status?: Status;
  priority?: Priority;
  query: string;
  assigneeId?: string;
  activeOnly: boolean;
  // Limits results to issues due strictly before this ISO timestamp.
  dueBefore?: string;
  // Limits results to overdue issues (due in the past, not DONE/CANCELED).
  overdueOnly: boolean;
  page: number;
  pageSize: number;
};

export type IssueListMeta = {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type IssueListResponse = {
  data: Issue[];
  meta: IssueListMeta;
};

export type IssueUpdateField =
  | "title"
  | "description"
  | "status"
  | "priority"
  | "assigneeId"
  | "gitBranch"
  | "dueDate";

export type CreateIssueInput = {
  title: string;
  description: string | null;
  projectId: string;
  assigneeId: string | null;
  priority: Priority;
  status: Status;
  creatorId: string | null;
  dueDate: string | null;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type UpdateIssueInput = Partial<{
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  assigneeId: string | null;
  gitBranch: string | null;
  // Normalized ISO-8601 timestamp; Prisma accepts it directly for DateTime.
  dueDate: string | null;
}>;

export type ExistingIssueForUpdate = {
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assigneeId: string | null;
  gitBranch: string | null;
  dueDate: string | null;
};

export type IssueUpdatePlan = {
  update: UpdateIssueInput;
  activities: string[];
};

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isStatus = (value: unknown): value is Status =>
  typeof value === "string" && STATUSES.includes(value as Status);

export const isPriority = (value: unknown): value is Priority =>
  typeof value === "string" && PRIORITIES.includes(value as Priority);

const optionalStringOrNull = (value: unknown, fieldName: string): ValidationResult<string | null | undefined> => {
  if (value === undefined) return { ok: true, data: undefined };
  if (value === null || value === "") return { ok: true, data: null };
  if (typeof value !== "string") return { ok: false, error: `${fieldName} must be a string or null.` };
  return { ok: true, data: value };
};

const optionalDateOrNull = (value: unknown, fieldName: string): ValidationResult<string | null | undefined> => {
  if (value === undefined) return { ok: true, data: undefined };
  if (value === null || value === "") return { ok: true, data: null };
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    return { ok: false, error: `${fieldName} must be a valid date or null.` };
  }
  return { ok: true, data: new Date(value).toISOString() };
};

const optionalQueryString = (value: string | null) => {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
};

const parsePositiveInt = (value: string | null, defaultValue: number, maxValue: number) => {
  if (!value) return { ok: true as const, data: defaultValue };
  if (!/^\d+$/.test(value)) return { ok: false as const, error: "Pagination values must be positive integers." };
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return { ok: false as const, error: "Pagination values must be positive integers." };
  }
  return { ok: true as const, data: Math.min(parsed, maxValue) };
};

const parseBooleanQueryFlag = (value: string | null) =>
  value === "1" || value === "true";

export const getEmptyProjectCounts = (): ProjectCounts => ({
  total: 0,
  backlog: 0,
  todo: 0,
  in_progress: 0,
  done: 0,
  canceled: 0,
});

export type IssueFilterTab = "all" | "assigned" | "my-active";

// "soon" = due within the next 7 days (overdue included), open issues only.
export type DueFilter = "any" | "overdue" | "soon";

export const DUE_SOON_WINDOW_DAYS = 7;

export type SavedViewFilters = {
  projectId: string | null;
  status: Status | null;
  priority: Priority | null;
  query: string;
  due: DueFilter;
  tab: IssueFilterTab;
};

export type SavedView = {
  id: string;
  name: string;
  filters: SavedViewFilters;
};

const FILTER_TABS: IssueFilterTab[] = ["all", "assigned", "my-active"];
const DUE_FILTERS: DueFilter[] = ["any", "overdue", "soon"];

const normalizeDueFilter = (raw: Record<string, unknown>): DueFilter => {
  if (DUE_FILTERS.includes(raw.due as DueFilter)) return raw.due as DueFilter;
  // Views saved before the 3-way due filter stored a boolean overdueOnly.
  if (raw.overdueOnly === true) return "overdue";
  return "any";
};

const normalizeSavedViewFilters = (value: unknown): SavedViewFilters => {
  const raw = isRecord(value) ? value : {};
  return {
    projectId: typeof raw.projectId === "string" && raw.projectId ? raw.projectId : null,
    status: isStatus(raw.status) ? raw.status : null,
    priority: isPriority(raw.priority) ? raw.priority : null,
    query: typeof raw.query === "string" ? raw.query : "",
    due: normalizeDueFilter(raw),
    tab: FILTER_TABS.includes(raw.tab as IssueFilterTab) ? (raw.tab as IssueFilterTab) : "all",
  };
};

// Saved views live in localStorage (Vector is local-first), so parsing must
// survive any historical or hand-edited payload without throwing.
export const parseSavedViews = (raw: string | null): SavedView[] => {
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const views: SavedView[] = [];
  for (const entry of parsed) {
    if (!isRecord(entry)) continue;
    const id = typeof entry.id === "string" ? entry.id : "";
    const name = typeof entry.name === "string" ? entry.name.trim() : "";
    if (!id || !name) continue;
    views.push({ id, name, filters: normalizeSavedViewFilters(entry.filters) });
  }
  return views;
};

export const serializeSavedViews = (views: SavedView[]): string => JSON.stringify(views);

export const createSavedView = (name: string, filters: SavedViewFilters): SavedView => ({
  id: crypto.randomUUID(),
  name: name.trim(),
  filters: normalizeSavedViewFilters(filters),
});

export type IssueStats = {
  totals: { issues: number; projects: number; users: number };
  byStatus: Record<Status, number>;
  byPriority: Record<Priority, number>;
  overdue: number;
  activityLast7Days: number;
  generatedAt: string;
};

export const buildStatusCounts = (
  rows: Array<{ status: string; count: number }>
): Record<Status, number> => {
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0])) as Record<Status, number>;
  for (const row of rows) {
    if (isStatus(row.status)) counts[row.status] += row.count;
  }
  return counts;
};

export const buildPriorityCounts = (
  rows: Array<{ priority: string; count: number }>
): Record<Priority, number> => {
  const counts = Object.fromEntries(PRIORITIES.map((priority) => [priority, 0])) as Record<Priority, number>;
  for (const row of rows) {
    if (isPriority(row.priority)) counts[row.priority] += row.count;
  }
  return counts;
};

export const isIssueOverdue = (
  dueDate: string | null,
  status: string,
  now: Date = new Date()
): boolean => {
  if (!dueDate) return false;
  if (status === STATUS.DONE || status === STATUS.CANCELED) return false;
  const due = Date.parse(dueDate);
  return Number.isFinite(due) && due < now.getTime();
};

export const getNextFocusedIndex = (
  currentIndex: number,
  direction: "up" | "down",
  itemCount: number
) => {
  if (itemCount <= 0) return 0;
  if (direction === "up") return Math.max(0, currentIndex - 1);
  return Math.min(currentIndex + 1, itemCount - 1);
};

export const getStatusForShortcutKey = (key: string): Status | null => {
  const normalized = key.toLowerCase();
  if (normalized === "b") return STATUS.BACKLOG;
  if (normalized === "t") return STATUS.TODO;
  if (normalized === "i") return STATUS.IN_PROGRESS;
  if (normalized === "d") return STATUS.DONE;
  if (normalized === "c") return STATUS.CANCELED;
  return null;
};

export const getPriorityForShortcutKey = (key: string): Priority | null => {
  const normalized = key.toLowerCase();
  if (normalized === "u") return PRIORITY.URGENT;
  if (normalized === "h") return PRIORITY.HIGH;
  if (normalized === "m") return PRIORITY.MEDIUM;
  if (normalized === "l") return PRIORITY.LOW;
  if (normalized === "n") return PRIORITY.NO_PRIORITY;
  return null;
};

export const buildIssueUpdatePlan = (
  existing: ExistingIssueForUpdate,
  input: UpdateIssueInput,
  assigneeName?: string | null
): IssueUpdatePlan => {
  const update: UpdateIssueInput = {};
  const activities: string[] = [];

  if (input.title !== undefined && input.title !== existing.title) {
    update.title = input.title;
    activities.push(`Title updated to "${input.title}".`);
  }

  if (input.description !== undefined && input.description !== existing.description) {
    update.description = input.description;
    activities.push("Description updated.");
  }

  if (input.status !== undefined && input.status !== existing.status) {
    update.status = input.status;
    activities.push(`Status changed from ${existing.status} to ${input.status}.`);
  }

  if (input.priority !== undefined && input.priority !== existing.priority) {
    update.priority = input.priority;
    activities.push(`Priority changed from ${existing.priority} to ${input.priority}.`);
  }

  if (input.assigneeId !== undefined && input.assigneeId !== existing.assigneeId) {
    update.assigneeId = input.assigneeId;
    activities.push(input.assigneeId ? `Assigned to ${assigneeName || "Unknown User"}.` : "Unassigned issue.");
  }

  if (input.gitBranch !== undefined && input.gitBranch !== existing.gitBranch) {
    update.gitBranch = input.gitBranch;
    activities.push(input.gitBranch ? `Linked to branch "${input.gitBranch}".` : "Removed branch link.");
  }

  if (input.dueDate !== undefined && input.dueDate !== existing.dueDate) {
    update.dueDate = input.dueDate;
    activities.push(input.dueDate ? `Due date set to ${input.dueDate.slice(0, 10)}.` : "Due date removed.");
  }

  return { update, activities };
};

export const validateIssueListQuery = (searchParams: URLSearchParams): ValidationResult<IssueListQuery> => {
  const statusParam = optionalQueryString(searchParams.get("status"));
  const priorityParam = optionalQueryString(searchParams.get("priority"));
  const dueBeforeParam = optionalQueryString(searchParams.get("dueBefore"));
  const page = parsePositiveInt(searchParams.get("page"), 1, 100_000);
  const pageSize = parsePositiveInt(searchParams.get("pageSize"), 50, 100);

  if (!page.ok) return page;
  if (!pageSize.ok) return pageSize;
  if (statusParam && !isStatus(statusParam)) return { ok: false, error: "Invalid status." };
  if (priorityParam && !isPriority(priorityParam)) return { ok: false, error: "Invalid priority." };
  if (dueBeforeParam && Number.isNaN(Date.parse(dueBeforeParam))) {
    return { ok: false, error: "dueBefore must be a valid date." };
  }
  const status = statusParam as Status | undefined;
  const priority = priorityParam as Priority | undefined;

  return {
    ok: true,
    data: {
      projectId: optionalQueryString(searchParams.get("projectId"))?.toUpperCase(),
      status,
      priority,
      query: searchParams.get("query")?.trim() ?? "",
      assigneeId: optionalQueryString(searchParams.get("assigneeId")),
      activeOnly: parseBooleanQueryFlag(searchParams.get("activeOnly")),
      dueBefore: dueBeforeParam ? new Date(dueBeforeParam).toISOString() : undefined,
      overdueOnly: parseBooleanQueryFlag(searchParams.get("overdueOnly")),
      page: page.data,
      pageSize: pageSize.data,
    },
  };
};

export const validateCreateIssueInput = (value: unknown): ValidationResult<CreateIssueInput> => {
  if (!isRecord(value)) {
    return { ok: false, error: "Request body must be an object." };
  }

  const title = typeof value.title === "string" ? value.title.trim() : "";
  const projectId = typeof value.projectId === "string" ? value.projectId.trim().toUpperCase() : "";
  if (!title || !projectId) {
    return { ok: false, error: "Title and projectId are required." };
  }

  const description = optionalStringOrNull(value.description, "description");
  if (!description.ok) return description;
  const assigneeId = optionalStringOrNull(value.assigneeId, "assigneeId");
  if (!assigneeId.ok) return assigneeId;
  const creatorId = optionalStringOrNull(value.creatorId, "creatorId");
  if (!creatorId.ok) return creatorId;
  const dueDate = optionalDateOrNull(value.dueDate, "dueDate");
  if (!dueDate.ok) return dueDate;

  if (value.status !== undefined && !isStatus(value.status)) {
    return { ok: false, error: "Invalid status." };
  }
  if (value.priority !== undefined && !isPriority(value.priority)) {
    return { ok: false, error: "Invalid priority." };
  }

  return {
    ok: true,
    data: {
      title,
      description: description.data ?? null,
      projectId,
      assigneeId: assigneeId.data ?? null,
      priority: value.priority === undefined ? PRIORITY.NO_PRIORITY : value.priority,
      status: value.status === undefined ? STATUS.TODO : value.status,
      creatorId: creatorId.data ?? null,
      dueDate: dueDate.data ?? null,
    },
  };
};

export const MAX_COMMENT_LENGTH = 4000;

export const validateCommentInput = (value: unknown): ValidationResult<{ body: string }> => {
  if (!isRecord(value)) {
    return { ok: false, error: "Request body must be an object." };
  }

  const body = typeof value.body === "string" ? value.body.trim() : "";
  if (!body) {
    return { ok: false, error: "Comment body is required." };
  }
  if (body.length > MAX_COMMENT_LENGTH) {
    return { ok: false, error: `Comment body must be ${MAX_COMMENT_LENGTH} characters or fewer.` };
  }

  return { ok: true, data: { body } };
};

// Comments authored by since-deleted users (authorId null) are frozen:
// nobody can edit or remove them through the API.
export const canModifyComment = (authorId: string | null, userId: string | null): boolean =>
  Boolean(authorId) && authorId === userId;

export const validateLoginInput = (value: unknown): ValidationResult<LoginInput> => {
  if (!isRecord(value)) {
    return { ok: false, error: "Request body must be an object." };
  }

  const email = typeof value.email === "string" ? value.email.trim().toLowerCase() : "";
  const password = typeof value.password === "string" ? value.password : "";

  if (!email || !password) {
    return { ok: false, error: "Email and password are required." };
  }

  if (!email.includes("@")) {
    return { ok: false, error: "Email must be valid." };
  }

  return { ok: true, data: { email, password } };
};

export const validateUpdateIssueInput = (value: unknown): ValidationResult<UpdateIssueInput> => {
  if (!isRecord(value)) {
    return { ok: false, error: "Request body must be an object." };
  }

  const update: UpdateIssueInput = {};

  if (value.title !== undefined) {
    if (typeof value.title !== "string" || !value.title.trim()) {
      return { ok: false, error: "title must be a non-empty string." };
    }
    update.title = value.title.trim();
  }

  const description = optionalStringOrNull(value.description, "description");
  if (!description.ok) return description;
  if (description.data !== undefined) update.description = description.data;

  const assigneeId = optionalStringOrNull(value.assigneeId, "assigneeId");
  if (!assigneeId.ok) return assigneeId;
  if (assigneeId.data !== undefined) update.assigneeId = assigneeId.data;

  const gitBranch = optionalStringOrNull(value.gitBranch, "gitBranch");
  if (!gitBranch.ok) return gitBranch;
  if (gitBranch.data !== undefined) update.gitBranch = gitBranch.data;

  const dueDate = optionalDateOrNull(value.dueDate, "dueDate");
  if (!dueDate.ok) return dueDate;
  if (dueDate.data !== undefined) update.dueDate = dueDate.data;

  if (value.status !== undefined) {
    if (!isStatus(value.status)) return { ok: false, error: "Invalid status." };
    update.status = value.status;
  }

  if (value.priority !== undefined) {
    if (!isPriority(value.priority)) return { ok: false, error: "Invalid priority." };
    update.priority = value.priority;
  }

  return { ok: true, data: update };
};
