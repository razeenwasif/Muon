export const VECTOR_ACTION_HEADER = "x-vector-action";
export const DEFAULT_MUTATION_ACTION = "mutation";

const getFirstHeaderValue = (value: string | null) =>
  value?.split(",")[0]?.trim() || null;

export const getRequestHost = (request: Request) =>
  getFirstHeaderValue(request.headers.get("x-forwarded-host")) ??
  getFirstHeaderValue(request.headers.get("host"));

export const isSameOriginRequest = (request: Request) => {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  const host = getRequestHost(request);
  if (!host) return false;

  try {
    const originUrl = new URL(origin);
    const forwardedProto = getFirstHeaderValue(request.headers.get("x-forwarded-proto"));
    return originUrl.host === host && (!forwardedProto || originUrl.protocol === `${forwardedProto}:`);
  } catch {
    return false;
  }
};

export const getMutationRequestError = (
  request: Request,
  expectedAction = DEFAULT_MUTATION_ACTION
) => {
  if (!isSameOriginRequest(request)) {
    return "State-changing requests only accept same-origin requests.";
  }

  if (request.headers.get(VECTOR_ACTION_HEADER) !== expectedAction) {
    return "Missing or invalid mutation confirmation header.";
  }

  return null;
};
