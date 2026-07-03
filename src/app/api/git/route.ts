import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { ApiError, assertMutationRequest, requireSessionUser, withRouteErrors } from "@/lib/api-route";
import { prisma } from "@/lib/db";
import { STATUS } from "@/lib/vector-domain";

// Structural rationale: this handler previously shelled out with execFileSync
// (blocking the event loop for up to the 2.5s timeout) and issued one
// findUnique per matched branch/commit inside the transaction. Git now runs
// async, issue state is fetched in a single query, and the transitions are
// planned in memory before a write-only transaction.
const execFileAsync = promisify(execFile);

const GIT_COMMAND_OPTIONS = {
  cwd: process.cwd(),
  timeout: 2_500,
  maxBuffer: 64 * 1024,
};

const ISSUE_ID_PATTERN = /([A-Z]+-[0-9]+)/gi;
const DONE_KEYWORDS = ["fix", "close", "resolve", "done", "complete", "finish"];

const isGitSyncEnabled = () =>
  process.env.NODE_ENV !== "production" || process.env.VECTOR_ENABLE_GIT_SYNC === "true";

const splitLines = (value: string, limit: number) =>
  value.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, limit);

const runGitLines = async (args: string[], limit: number, warning: string) => {
  try {
    const { stdout } = await execFileAsync("git", args, GIT_COMMAND_OPTIONS);
    return splitLines(stdout, limit);
  } catch (err) {
    console.warn(warning, err);
    return [];
  }
};

const matchIssueIds = (text: string) =>
  (text.match(ISSUE_ID_PATTERN) ?? []).map((id) => id.toUpperCase());

type SyncUpdate = {
  issueId: string;
  prevStatus: string;
  newStatus: string;
  reason: string;
};

type PlannedWrite = {
  issueId: string;
  data: { status: string; gitBranch?: string };
  action: string;
  update: SyncUpdate;
};

export const POST = withRouteErrors("POST /api/git", async (request: Request) => {
  await requireSessionUser();

  if (!isGitSyncEnabled()) {
    throw new ApiError(
      403,
      "Local git sync is disabled. Set VECTOR_ENABLE_GIT_SYNC=true to enable it in production."
    );
  }

  assertMutationRequest(request, "git-sync");

  const [branches, commits] = await Promise.all([
    runGitLines(["branch", "--format=%(refname:short)"], 100, "Failed to get git branches:"),
    runGitLines(["log", "-n", "20", "--oneline"], 20, "Failed to get git logs:"),
  ]);

  const doneCommits = commits.filter((commit) =>
    DONE_KEYWORDS.some((keyword) => commit.toLowerCase().includes(keyword))
  );

  const candidateIds = new Set<string>(
    [...branches, ...doneCommits].flatMap(matchIssueIds)
  );
  const candidateIssues = candidateIds.size > 0
    ? await prisma.issue.findMany({
        where: { id: { in: [...candidateIds] } },
        select: { id: true, status: true },
      })
    : [];
  // Tracks each issue's status as planned transitions are applied, so a later
  // rule sees the effect of an earlier one (e.g. branch -> IN_PROGRESS, then
  // commit -> DONE), matching the previous per-step re-read behavior.
  const statusById = new Map(candidateIssues.map((issue) => [issue.id, issue.status]));

  const planned: PlannedWrite[] = [];

  for (const branch of branches) {
    for (const id of matchIssueIds(branch)) {
      const status = statusById.get(id);
      if (status !== STATUS.BACKLOG && status !== STATUS.TODO) continue;

      statusById.set(id, STATUS.IN_PROGRESS);
      planned.push({
        issueId: id,
        data: { status: STATUS.IN_PROGRESS, gitBranch: branch },
        action: `Status auto-updated to IN_PROGRESS via git branch: "${branch}"`,
        update: {
          issueId: id,
          prevStatus: status,
          newStatus: STATUS.IN_PROGRESS,
          reason: `Found active branch "${branch}"`,
        },
      });
    }
  }

  for (const commit of doneCommits) {
    for (const id of matchIssueIds(commit)) {
      const status = statusById.get(id);
      if (status === undefined || status === STATUS.DONE) continue;

      statusById.set(id, STATUS.DONE);
      planned.push({
        issueId: id,
        data: { status: STATUS.DONE },
        action: `Status auto-updated to DONE via commit: "${commit}"`,
        update: {
          issueId: id,
          prevStatus: status,
          newStatus: STATUS.DONE,
          reason: `Commit: "${commit}"`,
        },
      });
    }
  }

  if (planned.length > 0) {
    await prisma.$transaction(async (tx) => {
      for (const write of planned) {
        await tx.issue.update({ where: { id: write.issueId }, data: write.data });
        await tx.activity.create({
          data: { issueId: write.issueId, action: write.action },
        });
      }
    });
  }

  return NextResponse.json({
    success: true,
    branches,
    recentCommits: commits,
    updatesSynced: planned.map((write) => write.update),
  });
});
