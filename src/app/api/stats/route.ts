import { NextResponse } from "next/server";
import { withRouteErrors } from "@/lib/api-route";
import { prisma } from "@/lib/db";
import {
  STATUS,
  buildPriorityCounts,
  buildStatusCounts,
  type IssueStats,
} from "@/lib/vector-domain";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const GET = withRouteErrors("GET /api/stats", async () => {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - SEVEN_DAYS_MS);

  const [statusGroups, priorityGroups, issueCount, projectCount, userCount, overdue, recentActivity] =
    await Promise.all([
      prisma.issue.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.issue.groupBy({ by: ["priority"], _count: { _all: true } }),
      prisma.issue.count(),
      prisma.project.count(),
      prisma.user.count(),
      prisma.issue.count({
        where: {
          dueDate: { lt: now },
          status: { notIn: [STATUS.DONE, STATUS.CANCELED] },
        },
      }),
      prisma.activity.count({ where: { timestamp: { gte: weekAgo } } }),
    ]);

  const stats: IssueStats = {
    totals: { issues: issueCount, projects: projectCount, users: userCount },
    byStatus: buildStatusCounts(
      statusGroups.map((row) => ({ status: row.status, count: row._count._all }))
    ),
    byPriority: buildPriorityCounts(
      priorityGroups.map((row) => ({ priority: row.priority, count: row._count._all }))
    ),
    overdue,
    activityLast7Days: recentActivity,
    generatedAt: now.toISOString(),
  };

  return NextResponse.json(stats);
});
