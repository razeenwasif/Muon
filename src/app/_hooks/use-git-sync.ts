"use client";

import { useCallback, useState } from "react";
import type { GitSyncLog } from "@/app/_components/dashboard-types";
import { apiJson } from "@/lib/vector-api";
import type { User } from "@/lib/vector-domain";

type GitSyncOptions = {
  currentUser: User | null;
  // Refetches issues + project counts after a sync applies status changes.
  refreshAfterSync: () => Promise<void>;
};

// Owns the git-sync trigger and its result panel state.
export function useGitSync({ currentUser, refreshAfterSync }: GitSyncOptions) {
  const [gitSyncing, setGitSyncing] = useState(false);
  const [gitSyncLog, setGitSyncLog] = useState<GitSyncLog | null>(null);
  const [gitPanelOpen, setGitPanelOpen] = useState(false);

  const runGitSync = useCallback(async () => {
    if (!currentUser) {
      setGitSyncLog({
        branches: [],
        recentCommits: ["Sign in before running git sync."],
        updatesSynced: [],
      });
      setGitPanelOpen(true);
      return;
    }

    setGitSyncing(true);
    setGitPanelOpen(true);
    try {
      const syncLog = await apiJson<GitSyncLog>("/api/git", {
        method: "POST",
        headers: { "x-vector-action": "git-sync" },
      });
      setGitSyncLog(syncLog);
      await refreshAfterSync();
    } catch (error) {
      setGitSyncLog({
        branches: [],
        recentCommits: [error instanceof Error ? error.message : "Git sync failed."],
        updatesSynced: [],
      });
    } finally {
      setGitSyncing(false);
    }
  }, [currentUser, refreshAfterSync]);

  const closeGitPanel = useCallback(() => setGitPanelOpen(false), []);

  return { gitSyncing, gitSyncLog, gitPanelOpen, runGitSync, closeGitPanel };
}
