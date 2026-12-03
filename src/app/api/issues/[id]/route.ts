import { NextResponse } from "next/server";
import {
  ApiError,
  assertMutationRequest,
  requireSessionUser,
  unwrapValidation,
  withRouteErrors,
} from "@/lib/api-route";
import { prisma } from "@/lib/db";
import { issueInclude } from "@/lib/issue-queries";
import { buildIssueUpdatePlan, validateUpdateIssueInput } from "@/lib/vector-domain";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withRouteErrors(
  "GET /api/issues/[id]",
  async (_request: Request, { params }: RouteContext) => {
    const { id } = await params;
    const issue = await prisma.issue.findUnique({ where: { id }, include: issueInclude });
    if (!issue) throw new ApiError(404, "Issue not found");
    return NextResponse.json(issue);
  }
);

export const PUT = withRouteErrors(
  "PUT /api/issues/[id]",
  async (request: Request, { params }: RouteContext) => {
    assertMutationRequest(request);
    await requireSessionUser();

    const { id } = await params;
    const input = unwrapValidation(validateUpdateIssueInput(await request.json()));

    const existing = await prisma.issue.findUnique({
      where: { id },
      include: issueInclude,
    });
    if (!existing) throw new ApiError(404, "Issue not found");

    const newAssignee = input.assigneeId && input.assigneeId !== existing.assigneeId
      ? await prisma.user.findUnique({ where: { id: input.assigneeId }, select: { name: true } })
      : null;
    const { update, activities } = buildIssueUpdatePlan(
      // The plan compares normalized ISO strings; Prisma returns Date objects.
      { ...existing, dueDate: existing.dueDate?.toISOString() ?? null },
      input,
      newAssignee?.name
    );

    if (Object.keys(update).length === 0) {
      return NextResponse.json(existing);
    }

    const updatedIssue = await prisma.$transaction(async (tx) => {
      await tx.issue.update({
        where: { id },
        data: update,
      });

      if (activities.length > 0) {
        await tx.activity.createMany({
          data: activities.map((action) => ({
            issueId: id,
            action,
          })),
        });
      }

      return tx.issue.findUniqueOrThrow({
        where: { id },
        include: issueInclude,
      });
    });

    return NextResponse.json(updatedIssue);
  }
);

export const DELETE = withRouteErrors(
  "DELETE /api/issues/[id]",
  async (request: Request, { params }: RouteContext) => {
    assertMutationRequest(request);
    await requireSessionUser();

    const { id } = await params;

    const existing = await prisma.issue.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Issue not found");

    await prisma.issue.delete({ where: { id } });

    return NextResponse.json({ success: true, message: `Issue ${id} deleted.` });
  }
);
