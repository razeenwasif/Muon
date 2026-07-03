import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import ts from "typescript";

const loadDomainModule = async () => {
  const source = await readFile(new URL("../src/lib/vector-domain.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const encoded = Buffer.from(outputText).toString("base64");
  return import(`data:text/javascript;base64,${encoded}`);
};

const domain = await loadDomainModule();

test("validateCreateIssueInput normalizes valid input", () => {
  const result = domain.validateCreateIssueInput({
    title: "  Ship server routes  ",
    projectId: "vec",
    description: "",
    assigneeId: "",
  });

  assert.equal(result.ok, true);
  assert.equal(result.data.title, "Ship server routes");
  assert.equal(result.data.projectId, "VEC");
  assert.equal(result.data.description, null);
  assert.equal(result.data.assigneeId, null);
  assert.equal(result.data.creatorId, null);
  assert.equal(result.data.status, domain.STATUS.TODO);
  assert.equal(result.data.priority, domain.PRIORITY.NO_PRIORITY);
});

test("validateCreateIssueInput rejects invalid status and priority", () => {
  assert.deepEqual(domain.validateCreateIssueInput({
    title: "Bad status",
    projectId: "VEC",
    status: "STARTED",
  }), { ok: false, error: "Invalid status." });

  assert.deepEqual(domain.validateCreateIssueInput({
    title: "Bad priority",
    projectId: "VEC",
    priority: "BLOCKER",
  }), { ok: false, error: "Invalid priority." });
});

test("validateUpdateIssueInput trims title and preserves nullables", () => {
  const result = domain.validateUpdateIssueInput({
    title: "  Rename issue  ",
    description: null,
    gitBranch: "",
    status: domain.STATUS.DONE,
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.data, {
    title: "Rename issue",
    description: null,
    gitBranch: null,
    status: domain.STATUS.DONE,
  });
});

test("validateIssueListQuery parses filters and clamps page size", () => {
  const params = new URLSearchParams({
    projectId: "vec",
    status: domain.STATUS.IN_PROGRESS,
    priority: domain.PRIORITY.URGENT,
    query: "  branch work  ",
    assigneeId: "usr_1",
    activeOnly: "true",
    page: "3",
    pageSize: "500",
  });

  const result = domain.validateIssueListQuery(params);

  assert.equal(result.ok, true);
  assert.deepEqual(result.data, {
    projectId: "VEC",
    status: domain.STATUS.IN_PROGRESS,
    priority: domain.PRIORITY.URGENT,
    query: "branch work",
    assigneeId: "usr_1",
    activeOnly: true,
    page: 3,
    pageSize: 100,
  });
});

test("validateIssueListQuery rejects invalid filters and pagination", () => {
  assert.deepEqual(domain.validateIssueListQuery(new URLSearchParams({
    status: "STARTED",
  })), { ok: false, error: "Invalid status." });

  assert.deepEqual(domain.validateIssueListQuery(new URLSearchParams({
    priority: "BLOCKER",
  })), { ok: false, error: "Invalid priority." });

  assert.deepEqual(domain.validateIssueListQuery(new URLSearchParams({
    page: "0",
  })), { ok: false, error: "Pagination values must be positive integers." });
});

test("validateLoginInput normalizes email and requires credentials", () => {
  assert.deepEqual(domain.validateLoginInput({
    email: "  ALICE@VECTOR.LOCAL ",
    password: "vector-demo",
  }), {
    ok: true,
    data: {
      email: "alice@vector.local",
      password: "vector-demo",
    },
  });

  assert.deepEqual(domain.validateLoginInput({
    email: "",
    password: "vector-demo",
  }), { ok: false, error: "Email and password are required." });

  assert.deepEqual(domain.validateLoginInput({
    email: "alice",
    password: "vector-demo",
  }), { ok: false, error: "Email must be valid." });
});

test("keyboard helpers clamp focus and resolve shortcuts", () => {
  assert.equal(domain.getNextFocusedIndex(0, "up", 5), 0);
  assert.equal(domain.getNextFocusedIndex(0, "down", 0), 0);
  assert.equal(domain.getNextFocusedIndex(2, "down", 3), 2);
  assert.equal(domain.getNextFocusedIndex(1, "down", 3), 2);

  assert.equal(domain.getStatusForShortcutKey("i"), domain.STATUS.IN_PROGRESS);
  assert.equal(domain.getStatusForShortcutKey("x"), null);
  assert.equal(domain.getPriorityForShortcutKey("u"), domain.PRIORITY.URGENT);
  assert.equal(domain.getPriorityForShortcutKey("x"), null);
});

test("buildIssueUpdatePlan records only changed issue fields", () => {
  const result = domain.buildIssueUpdatePlan({
    title: "Old title",
    description: "Old description",
    status: domain.STATUS.TODO,
    priority: domain.PRIORITY.LOW,
    assigneeId: "usr_1",
    gitBranch: null,
  }, {
    title: "New title",
    description: "Old description",
    status: domain.STATUS.IN_PROGRESS,
    priority: domain.PRIORITY.URGENT,
    assigneeId: "usr_2",
    gitBranch: "feature/VEC-9-auth-tests",
  }, "Bob Miller");

  assert.deepEqual(result.update, {
    title: "New title",
    status: domain.STATUS.IN_PROGRESS,
    priority: domain.PRIORITY.URGENT,
    assigneeId: "usr_2",
    gitBranch: "feature/VEC-9-auth-tests",
  });
  assert.deepEqual(result.activities, [
    'Title updated to "New title".',
    `Status changed from ${domain.STATUS.TODO} to ${domain.STATUS.IN_PROGRESS}.`,
    `Priority changed from ${domain.PRIORITY.LOW} to ${domain.PRIORITY.URGENT}.`,
    "Assigned to Bob Miller.",
    'Linked to branch "feature/VEC-9-auth-tests".',
  ]);
});

test("buildIssueUpdatePlan handles nullable fields and no-op updates", () => {
  const noOp = domain.buildIssueUpdatePlan({
    title: "Stable",
    description: null,
    status: domain.STATUS.TODO,
    priority: domain.PRIORITY.NO_PRIORITY,
    assigneeId: null,
    gitBranch: null,
  }, {});

  assert.deepEqual(noOp, { update: {}, activities: [] });

  const nullable = domain.buildIssueUpdatePlan({
    title: "Stable",
    description: "Remove this",
    status: domain.STATUS.TODO,
    priority: domain.PRIORITY.NO_PRIORITY,
    assigneeId: "usr_1",
    gitBranch: "feature/VEC-1",
  }, {
    description: null,
    assigneeId: null,
    gitBranch: null,
  });

  assert.deepEqual(nullable.update, {
    description: null,
    assigneeId: null,
    gitBranch: null,
  });
  assert.deepEqual(nullable.activities, [
    "Description updated.",
    "Unassigned issue.",
    "Removed branch link.",
  ]);
});

test("validateCreateIssueInput normalizes and validates due dates", () => {
  const withDueDate = domain.validateCreateIssueInput({
    title: "Ship due dates",
    projectId: "VEC",
    dueDate: "2026-08-01",
  });
  assert.equal(withDueDate.ok, true);
  assert.equal(withDueDate.data.dueDate, "2026-08-01T00:00:00.000Z");

  const withoutDueDate = domain.validateCreateIssueInput({
    title: "No deadline",
    projectId: "VEC",
    dueDate: "",
  });
  assert.equal(withoutDueDate.ok, true);
  assert.equal(withoutDueDate.data.dueDate, null);

  const omitted = domain.validateCreateIssueInput({
    title: "Omitted deadline",
    projectId: "VEC",
  });
  assert.equal(omitted.ok, true);
  assert.equal(omitted.data.dueDate, null);

  assert.deepEqual(domain.validateCreateIssueInput({
    title: "Bad deadline",
    projectId: "VEC",
    dueDate: "not-a-date",
  }), { ok: false, error: "dueDate must be a valid date or null." });

  assert.deepEqual(domain.validateCreateIssueInput({
    title: "Bad deadline type",
    projectId: "VEC",
    dueDate: 1234,
  }), { ok: false, error: "dueDate must be a valid date or null." });
});

test("validateUpdateIssueInput normalizes and validates due dates", () => {
  const set = domain.validateUpdateIssueInput({ dueDate: "2026-08-01" });
  assert.equal(set.ok, true);
  assert.deepEqual(set.data, { dueDate: "2026-08-01T00:00:00.000Z" });

  const cleared = domain.validateUpdateIssueInput({ dueDate: null });
  assert.equal(cleared.ok, true);
  assert.deepEqual(cleared.data, { dueDate: null });

  const untouched = domain.validateUpdateIssueInput({ title: "Only title" });
  assert.equal(untouched.ok, true);
  assert.equal("dueDate" in untouched.data, false);

  assert.deepEqual(domain.validateUpdateIssueInput({ dueDate: "soon" }),
    { ok: false, error: "dueDate must be a valid date or null." });
});

test("isIssueOverdue flags past-due open issues only", () => {
  const now = new Date("2026-08-15T12:00:00.000Z");

  assert.equal(domain.isIssueOverdue("2026-08-01T00:00:00.000Z", domain.STATUS.TODO, now), true);
  assert.equal(domain.isIssueOverdue("2026-09-01T00:00:00.000Z", domain.STATUS.TODO, now), false);
  assert.equal(domain.isIssueOverdue("2026-08-01T00:00:00.000Z", domain.STATUS.DONE, now), false);
  assert.equal(domain.isIssueOverdue("2026-08-01T00:00:00.000Z", domain.STATUS.CANCELED, now), false);
  assert.equal(domain.isIssueOverdue(null, domain.STATUS.TODO, now), false);
});

test("buildIssueUpdatePlan records due date changes", () => {
  const baseIssue = {
    title: "Stable",
    description: null,
    status: domain.STATUS.TODO,
    priority: domain.PRIORITY.NO_PRIORITY,
    assigneeId: null,
    gitBranch: null,
    dueDate: null,
  };

  const set = domain.buildIssueUpdatePlan(baseIssue, { dueDate: "2026-08-01T00:00:00.000Z" });
  assert.deepEqual(set.update, { dueDate: "2026-08-01T00:00:00.000Z" });
  assert.deepEqual(set.activities, ["Due date set to 2026-08-01."]);

  const removed = domain.buildIssueUpdatePlan(
    { ...baseIssue, dueDate: "2026-08-01T00:00:00.000Z" },
    { dueDate: null },
  );
  assert.deepEqual(removed.update, { dueDate: null });
  assert.deepEqual(removed.activities, ["Due date removed."]);

  const unchanged = domain.buildIssueUpdatePlan(
    { ...baseIssue, dueDate: "2026-08-01T00:00:00.000Z" },
    { dueDate: "2026-08-01T00:00:00.000Z" },
  );
  assert.deepEqual(unchanged, { update: {}, activities: [] });
});
