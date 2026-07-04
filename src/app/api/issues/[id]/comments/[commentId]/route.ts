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
import { canModifyComment, validateCommentInput, type User } from "@/lib/vector-domain";

type RouteContext = { params: Promise<{ id: string; commentId: string }> };

// Loads the comment, confirming it belongs to the issue in the URL and that
// the current user is its author. Comments by deleted users are frozen.
const requireOwnComment = async (issueId: string, commentId: string, currentUser: User) => {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { id: true, issueId: true, authorId: true },
  });
  if (!comment || comment.issueId !== issueId) {
    throw new ApiError(404, "Comment not found");
  }
  if (!canModifyComment(comment.authorId, currentUser.id)) {
    throw new ApiError(403, "You can only modify your own comments.");
  }
  return comment;
};

export const PUT = withRouteErrors(
  "PUT /api/issues/[id]/comments/[commentId]",
  async (request: Request, { params }: RouteContext) => {
    assertMutationRequest(request);
    const currentUser = await requireSessionUser();

    const { id, commentId } = await params;
    const { body } = unwrapValidation(validateCommentInput(await request.json()));

    await requireOwnComment(id, commentId, currentUser);

    await prisma.comment.update({
      where: { id: commentId },
      data: { body, editedAt: new Date() },
    });

    const updatedIssue = await prisma.issue.findUniqueOrThrow({
      where: { id },
      include: issueInclude,
    });
    return NextResponse.json(updatedIssue);
  }
);

export const DELETE = withRouteErrors(
  "DELETE /api/issues/[id]/comments/[commentId]",
  async (request: Request, { params }: RouteContext) => {
    assertMutationRequest(request);
    const currentUser = await requireSessionUser();

    const { id, commentId } = await params;

    await requireOwnComment(id, commentId, currentUser);

    const updatedIssue = await prisma.$transaction(async (tx) => {
      await tx.comment.delete({ where: { id: commentId } });
      await tx.activity.create({
        data: {
          issueId: id,
          action: `Comment deleted by ${currentUser.name}.`,
        },
      });
      return tx.issue.findUniqueOrThrow({
        where: { id },
        include: issueInclude,
      });
    });

    return NextResponse.json(updatedIssue);
  }
);
