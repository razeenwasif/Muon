import { NextResponse } from "next/server";
import { ApiError, assertMutationRequest, unwrapValidation, withRouteErrors } from "@/lib/api-route";
import { clearSessionUser, getCurrentUser, publicUserSelect, setSessionUser, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { validateLoginInput } from "@/lib/vector-domain";

export const GET = withRouteErrors("GET /api/auth/session", async () => {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
});

export const POST = withRouteErrors("POST /api/auth/session", async (request: Request) => {
  assertMutationRequest(request);

  const { email, password } = unwrapValidation(validateLoginInput(await request.json()));

  const authUser = await prisma.user.findUnique({ where: { email } });
  if (!authUser || !verifyPassword(password, authUser.passwordSalt, authUser.passwordHash)) {
    throw new ApiError(401, "Invalid email or password.");
  }

  await setSessionUser(authUser.id);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: authUser.id },
    select: publicUserSelect,
  });
  return NextResponse.json({ user });
});

export const DELETE = withRouteErrors("DELETE /api/auth/session", async (request: Request) => {
  assertMutationRequest(request);

  await clearSessionUser();
  return NextResponse.json({ user: null });
});
