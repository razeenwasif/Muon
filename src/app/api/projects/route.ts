import { NextResponse } from "next/server";
import { withRouteErrors } from "@/lib/api-route";
import { prisma } from "@/lib/db";
import { getEmptyProjectCounts, STATUS, type ProjectCounts } from "@/lib/vector-domain";

export const GET = withRouteErrors("GET /api/projects", async () => {
  const [projects, statusCounts] = await Promise.all([
    prisma.project.findMany({
      orderBy: { id: "asc" },
    }),
    prisma.issue.groupBy({
      by: ["projectId", "status"],
      _count: { _all: true },
    }),
  ]);

  const countsByProject = new Map<string, ProjectCounts>();
  for (const row of statusCounts) {
    const counts = countsByProject.get(row.projectId) ?? getEmptyProjectCounts();
    const count = row._count._all;
    counts.total += count;
    if (row.status === STATUS.BACKLOG) counts.backlog += count;
    if (row.status === STATUS.TODO) counts.todo += count;
    if (row.status === STATUS.IN_PROGRESS) counts.in_progress += count;
    if (row.status === STATUS.DONE) counts.done += count;
    if (row.status === STATUS.CANCELED) counts.canceled += count;
    countsByProject.set(row.projectId, counts);
  }

  const projectsWithCounts = projects.map((project) => ({
    ...project,
    counts: countsByProject.get(project.id) ?? getEmptyProjectCounts(),
  }));

  return NextResponse.json(projectsWithCounts);
});
