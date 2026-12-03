"use client";

import { useCallback, useEffect, useState } from "react";
import { apiJson } from "@/lib/vector-api";
import type { Issue } from "@/lib/vector-domain";

// Loads one issue for the issue page and reloads it on demand after edits.
export function useIssue(id: string) {
  const [issue, setIssue] = useState<Issue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setIssue(await apiJson<Issue>(`/api/issues/${encodeURIComponent(id)}`));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the issue.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timeout);
  }, [reload]);

  return { issue, error, loading, reload };
}
