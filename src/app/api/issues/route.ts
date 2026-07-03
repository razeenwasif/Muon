import { Prisma } from "@prisma/client";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  ApiError,
  assertMutationRequest,
  requireSessionUser,
  unwrapValidation,
  withRouteErrors,
} from "@/lib/api-route";
import { prisma } from "@/lib/db";
import { getNextIssueNumber, issueInclude } from "@/lib/issue-queries";
import {
  STATUS,
  validateCreateIssueInput,
  validateIssueListQuery,
} from "@/lib/vector-domain";

export const GET = withRouteErrors("GET /api/issues", async (request: NextRequest) => {
  const { projectId, status, priority, query, assigneeId, activeOnly, dueBefore, overdueOnly, page, pageSize } =
    unwrapValidation(validateIssueListQuery(request.nextUrl.searchParams));

  // Overdue means "due in the past and still open", so it shares the
  // closed-status exclusion with activeOnly. A `lt` filter on dueDate never
  // matches NULL, which is what keeps undated issues out of due-date views.
  const excludeClosed = activeOnly || overdueOnly;
  const dueBeforeLimit = overdueOnly ? new Date() : dueBefore ? new Date(dueBefore) : undefined;

  const where: Prisma.IssueWhereInput = {
    projectId,
    status: excludeClosed
      ? { equals: status, notIn: [STATUS.DONE, STATUS.CANCELED] }
      : status,
    priority,
    assigneeId,
    dueDate: dueBeforeLimit ? { lt: dueBeforeLimit } : undefined,
    OR: query
      ? [
          { id: { contains: query } },
          { title: { contains: query } },
          { description: { contains: query } },
        ]
      : undefined,
  };

  const total = await prisma.issue.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const issues = await prisma.issue.findMany({
    where,
    include: issueInclude,
    orderBy: { updatedAt: "desc" },
    skip: (currentPage - 1) * pageSize,
    take: pageSize,
  });

  return NextResponse.json({
    data: issues,
    meta: {
      total,
      page: currentPage,
      pageSize,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  });
});

// Concurrent creates from another server process can still race to the same
// generated id; a unique violation there is safe to retry from scratch.
const MAX_CREATE_ATTEMPTS = 3;

export const POST = withRouteErrors("POST /api/issues", async (request: Request) => {
  assertMutationRequest(request);
  const currentUser = await requireSessionUser();

  const { title, description, projectId, assigneeId, priority, status, dueDate } =
    unwrapValidation(validateCreateIssueInput(await request.json()));

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw new ApiError(404, "Project not found");

  const createIssue = () =>
    prisma.$transaction(async (tx) => {
      const issueNumber = await getNextIssueNumber(tx, projectId);
      const createdIssue = await tx.issue.create({
        data: {
          id: `${projectId}-${issueNumber}`,
          title,
          description,
          status,
          priority,
          projectId,
          assigneeId: assigneeId || null,
          creatorId: currentUser.id,
          dueDate,
        },
      });

      await tx.activity.create({
        data: {
          issueId: createdIssue.id,
          action: "Issue created.",
        },
      });

      return tx.issue.findUniqueOrThrow({
        where: { id: createdIssue.id },
        include: issueInclude,
      });
    });

  for (let attempt = 1; ; attempt += 1) {
    try {
      return NextResponse.json(await createIssue());
    } catch (error: unknown) {
      const isDuplicateId =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
      if (!isDuplicateId || attempt >= MAX_CREATE_ATTEMPTS) throw error;
    }
  }
});
