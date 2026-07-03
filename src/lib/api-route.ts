import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { DEFAULT_MUTATION_ACTION, getMutationRequestError } from "@/lib/request-security";
import type { User, ValidationResult } from "@/lib/vector-domain";

// Structural rationale: every route handler previously repeated the same
// try/catch + `{ error }` envelope and auth/CSRF preamble. Guards here throw
// ApiError to short-circuit, and withRouteErrors converts any throw into the
// same JSON envelope the API always returned, so handlers stay linear.
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Unexpected server error";

type RouteHandler<Args extends unknown[]> = (...args: Args) => Promise<NextResponse>;

export const withRouteErrors = <Args extends unknown[]>(
  label: string,
  handler: RouteHandler<Args>
): RouteHandler<Args> =>
  async (...args) => {
    try {
      return await handler(...args);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error(`${label} error:`, error);
      return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
    }
  };

export const requireSessionUser = async (): Promise<User> => {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Authentication required.");
  return user;
};

export const assertMutationRequest = (
  request: Request,
  expectedAction: string = DEFAULT_MUTATION_ACTION
): void => {
  const securityError = getMutationRequestError(request, expectedAction);
  if (securityError) throw new ApiError(403, securityError);
};

export const unwrapValidation = <T>(result: ValidationResult<T>): T => {
  if (!result.ok) throw new ApiError(400, result.error);
  return result.data;
};
