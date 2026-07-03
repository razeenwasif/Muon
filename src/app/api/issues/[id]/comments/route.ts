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
import { validateCommentInput } from "@/lib/vector-domain";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = withRouteErrors(
  "POST /api/issues/[id]/comments",
  async (request: Request, { params }: RouteContext) => {
    assertMutationRequest(request);
    const currentUser = await requireSessionUser();

    const { id } = await params;
    const { body } = unwrapValidation(validateCommentInput(await request.json()));

    const existing = await prisma.issue.findUnique({ where: { id }, select: { id: true } });
    if (!existing) throw new ApiError(404, "Issue not found");

    const updatedIssue = await prisma.$transaction(async (tx) => {
      await tx.comment.create({
        data: {
          issueId: id,
          authorId: currentUser.id,
          body,
        },
      });

      await tx.activity.create({
        data: {
          issueId: id,
          action: `Comment added by ${currentUser.name}.`,
        },
      });

      return tx.issue.findUniqueOrThrow({
        where: { id },
        include: issueInclude,
      });
    });

    return NextResponse.json(updatedIssue, { status: 201 });
  }
);
