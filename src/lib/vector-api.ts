import { DEFAULT_MUTATION_ACTION, VECTOR_ACTION_HEADER } from "@/lib/request-security";

export const apiJson = async <T,>(input: RequestInfo, init?: RequestInit): Promise<T> => {
  const method = init?.method?.toUpperCase() ?? "GET";
  const isMutation = !["GET", "HEAD", "OPTIONS"].includes(method);
  const headers = new Headers(init?.headers);

  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (isMutation && !headers.has(VECTOR_ACTION_HEADER)) {
    headers.set(VECTOR_ACTION_HEADER, DEFAULT_MUTATION_ACTION);
  }

  const response = await fetch(input, {
    ...init,
    headers,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
};
