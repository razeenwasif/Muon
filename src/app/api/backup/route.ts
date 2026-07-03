import { NextResponse } from "next/server";
import { assertMutationRequest, requireSessionUser, withRouteErrors } from "@/lib/api-route";
import { publicUserSelect } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createSqliteBackup } from "@/lib/sqlite-backup";

export const runtime = "nodejs";

export const GET = withRouteErrors("GET /api/backup", async () => {
  await requireSessionUser();

  const [users, projects, issues] = await Promise.all([
    prisma.user.findMany({ select: publicUserSelect, orderBy: { name: "asc" } }),
    prisma.project.findMany({ orderBy: { id: "asc" } }),
    prisma.issue.findMany({
      include: {
        activities: { orderBy: { timestamp: "asc" } },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return NextResponse.json({
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    users,
    projects,
    issues,
  });
});

export const POST = withRouteErrors("POST /api/backup", async (request: Request) => {
  assertMutationRequest(request);
  await requireSessionUser();

  const backup = await createSqliteBackup();

  return NextResponse.json({
    schemaVersion: 1,
    createdAt: backup.createdAt,
    path: backup.targetPath,
    prunedBackups: backup.prunedBackups,
    sizeBytes: backup.sizeBytes,
  }, { status: 201 });
});
