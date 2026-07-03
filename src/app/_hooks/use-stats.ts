"use client";

import { useCallback, useEffect, useState } from "react";
import { apiJson } from "@/lib/vector-api";
import type { IssueStats } from "@/lib/vector-domain";

// Owns the workspace-level stats shown in the sidebar insights card.
// Failures are swallowed: insights are decorative and must never take the
// dashboard down with them.
export function useStats({ ready }: { ready: boolean }) {
  const [stats, setStats] = useState<IssueStats | null>(null);

  const refreshStats = useCallback(async () => {
    try {
      setStats(await apiJson<IssueStats>("/api/stats"));
    } catch {
      setStats(null);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timeout = window.setTimeout(() => {
      void refreshStats();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [ready, refreshStats]);

  return { stats, refreshStats };
}
