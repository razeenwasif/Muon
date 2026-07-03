import { Prisma } from "@prisma/client";
import { publicUserSelect } from "@/lib/auth";

// Single source of truth for the issue payload shape the API returns;
// previously duplicated across the issues route handlers.
export const issueInclude = {
  project: true,
  assignee: { select: publicUserSelect },
  creator: { select: publicUserSelect },
  activities: {
    orderBy: { timestamp: "desc" },
  },
  comments: {
    orderBy: { createdAt: "asc" },
    include: { author: { select: publicUserSelect } },
  },
} satisfies Prisma.IssueInclude;

// Issue ids are "<PROJECT>-<number>", so string ordering cannot find the
// numeric max. Aggregating over the suffix in SQL replaces the previous
// approach of loading every issue id for the project into memory, and running
// it inside the caller's transaction closes the read-then-create race window.
export const getNextIssueNumber = async (
  tx: Prisma.TransactionClient,
  projectId: string
): Promise<number> => {
  const suffixStart = projectId.length + 2; // 1-based index just past "<PROJECT>-"
  const rows = await tx.$queryRaw<Array<{ max: number | bigint | null }>>`
    SELECT MAX(CAST(substr(id, ${suffixStart}) AS INTEGER)) AS max
    FROM "Issue"
    WHERE "projectId" = ${projectId}
  `;
  return Number(rows[0]?.max ?? 0) + 1;
};
