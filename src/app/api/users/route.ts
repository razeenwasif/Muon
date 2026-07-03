import { NextResponse } from "next/server";
import { withRouteErrors } from "@/lib/api-route";
import { publicUserSelect } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const GET = withRouteErrors("GET /api/users", async () => {
  const users = await prisma.user.findMany({
    select: publicUserSelect,
    orderBy: { name: "asc" },
  });
  return NextResponse.json(users);
});
