"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/_hooks/use-auth";
import { useBackupExport } from "@/app/_hooks/use-backup-export";
import { useGitSync } from "@/app/_hooks/use-git-sync";
import { useIssueActions } from "@/app/_hooks/use-issue-actions";
import { useIssueList } from "@/app/_hooks/use-issue-list";
import { useSavedViews } from "@/app/_hooks/use-saved-views";
import { useStats } from "@/app/_hooks/use-stats";
import { useWorkspaceData } from "@/app/_hooks/use-workspace-data";
import type { Issue, SavedView } from "@/lib/vector-domain";

type Overlay = "command" | "create" | "shortcuts" | "stats" | null;

function useWorkspaceState() {
  const router = useRouter();
  const auth = useAuth();
  const workspace = useWorkspaceData({ onSessionUser: auth.setCurrentUser });
  const issueList = useIssueList({ currentUser: auth.currentUser, ready: !workspace.loading });
  const { stats, refreshStats } = useStats({ ready: !workspace.loading });
  const actions = useIssueActions({
    currentUser: auth.currentUser,
    projects: workspace.projects,
    currentPage: issueList.issueListMeta?.page ?? 1,
    refreshIssues: issueList.refreshIssues,
    refreshProjects: workspace.refreshProjects,
    refreshStats,
    onIssueDeleted: () => router.push("/"),
  });
  const gitSync = useGitSync({ currentUser: auth.currentUser, refreshAfterSync: actions.refreshAfterMutation });
  const backup = useBackupExport({ currentUser: auth.currentUser });
  const savedViews = useSavedViews();

  const [overlay, setOverlay] = useState<Overlay>(null);
  // The issue the Send to Baryon modal is open for.
  const [sendTarget, setSendTarget] = useState<Issue | null>(null);
  // The issue the command menu acts on, when opened from an issue.
  const [contextIssue, setContextIssue] = useState<Issue | null>(null);

  const openOverlay = useCallback((next: Overlay) => setOverlay(next), []);
  const closeOverlay = useCallback(() => setOverlay(null), []);

  const applyView = useCallback((view: SavedView) => {
    issueList.setSelectedProjectId(view.filters.projectId);
    issueList.setSelectedStatus(view.filters.status);
    issueList.setSelectedPriority(view.filters.priority);
    issueList.setSearchQuery(view.filters.query);
    issueList.setDueFilter(view.filters.due);
    issueList.setActiveFilterTab(view.filters.tab);
    router.push("/");
  }, [issueList, router]);

  return {
    auth,
    workspace,
    issueList,
    stats,
    refreshStats,
    actions,
    gitSync,
    backup,
    savedViews,
    applyView,
    overlay,
    openOverlay,
    closeOverlay,
    sendTarget,
    openSendToBaryon: setSendTarget,
    closeSendToBaryon: useCallback(() => setSendTarget(null), []),
    contextIssue,
    setContextIssue,
  };
}

export type WorkspaceState = ReturnType<typeof useWorkspaceState>;

const WorkspaceContext = createContext<WorkspaceState | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const value = useWorkspaceState();
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return value;
}

// Convenience: the projects list keyed by id.
export function useProjectsById() {
  const { workspace } = useWorkspace();
  return useMemo(() => new Map(workspace.projects.map((project) => [project.id, project])), [workspace.projects]);
}
