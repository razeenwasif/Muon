import { createHmac, timingSafeEqual } from "crypto";
import { Prisma } from "@prisma/client";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
export { createPasswordCredentials, verifyPassword } from "@/lib/password";
import type { User } from "@/lib/vector-domain";

const SESSION_COOKIE = "vector_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

const getAuthSecret = () => {
  if (process.env.VECTOR_AUTH_SECRET) return process.env.VECTOR_AUTH_SECRET;
  if (process.env.NODE_ENV !== "production") return "vector-dev-session-secret";
  return null;
};

const signUserId = (userId: string) => {
  const secret = getAuthSecret();
  if (!secret) return null;
  return createHmac("sha256", secret).update(userId).digest("base64url");
};

const createSessionToken = (userId: string) => {
  const signature = signUserId(userId);
  return signature ? `${userId}.${signature}` : null;
};

const parseSessionToken = (token: string | undefined) => {
  if (!token) return null;
  const separatorIndex = token.lastIndexOf(".");
  if (separatorIndex === -1) return null;

  const userId = token.slice(0, separatorIndex);
  const signature = token.slice(separatorIndex + 1);
  const expectedSignature = signUserId(userId);
  if (!expectedSignature) return null;

  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (signatureBuffer.length !== expectedBuffer.length) return null;

  return timingSafeEqual(signatureBuffer, expectedBuffer) ? userId : null;
};

export const getCurrentUser = async (): Promise<User | null> => {
  const cookieStore = await cookies();
  const userId = parseSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (!userId) return null;

  return prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });
};

export const setSessionUser = async (userId: string) => {
  const token = createSessionToken(userId);
  if (!token) {
    throw new Error("VECTOR_AUTH_SECRET must be configured in production.");
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
};

export const clearSessionUser = async () => {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
};
