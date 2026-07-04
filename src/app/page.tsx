"use client";

import React, { useCallback, useRef, useState } from "react";
import { DashboardSidebar } from "@/app/_components/dashboard-sidebar";
import { CreateIssueModal, GitSyncPanel, KeyboardShortcutsModal, StatsPanel } from "@/app/_components/dashboard-modals";
import { IssueDetailDrawer } from "@/app/_components/issue-detail-drawer";
import { IssueWorkspace } from "@/app/_components/issue-workspace";
import { useAuth } from "@/app/_hooks/use-auth";
import { useBackupExport } from "@/app/_hooks/use-backup-export";
import { useGitSync } from "@/app/_hooks/use-git-sync";
import { useIssueActions } from "@/app/_hooks/use-issue-actions";
import { useIssueList } from "@/app/_hooks/use-issue-list";
import { useKeyboardShortcuts } from "@/app/_hooks/use-keyboard-shortcuts";
import { useSavedViews } from "@/app/_hooks/use-saved-views";
import { useStats } from "@/app/_hooks/use-stats";
import { useWorkspaceData } from "@/app/_hooks/use-workspace-data";
import type { SavedView } from "@/lib/vector-domain";

// Structural rationale: this component previously owned every piece of
// dashboard state (~20 useState) plus fetching, auth, git sync, backup, and
// keyboard handling. Each concern now lives in a hook under src/app/_hooks;
// this file only wires them together and renders.
export default function Dashboard() {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [shortcutsHelpOpen, setShortcutsHelpOpen] = useState(false);
  const [statsPanelOpen, setStatsPanelOpen] = useState(false);

  const auth = useAuth();
  const workspace = useWorkspaceData({ onSessionUser: auth.setCurrentUser });
  const issueList = useIssueList({
    currentUser: auth.currentUser,
    ready: !workspace.loading,
  });
  const { stats, refreshStats } = useStats({ ready: !workspace.loading });
  const actions = useIssueActions({
    currentUser: auth.currentUser,
    projects: workspace.projects,
    currentPage: issueList.issueListMeta?.page ?? 1,
    refreshIssues: issueList.refreshIssues,
    refreshProjects: workspace.refreshProjects,
    refreshStats,
    onIssueDeleted: () => setSelectedIssueId(null),
  });
  const gitSync = useGitSync({
    currentUser: auth.currentUser,
    refreshAfterSync: actions.refreshAfterMutation,
  });
  const backup = useBackupExport({ currentUser: auth.currentUser });
  const { savedViews, saveView, deleteView } = useSavedViews();

  const handleSaveView = () => {
    const name = prompt("Name this view:");
    if (!name?.trim()) return;
    saveView(name, {
      projectId: issueList.selectedProjectId,
      status: issueList.selectedStatus,
      priority: issueList.selectedPriority,
      query: issueList.searchQuery,
      due: issueList.dueFilter,
      tab: issueList.activeFilterTab,
    });
  };

  const handleApplyView = (view: SavedView) => {
    issueList.setSelectedProjectId(view.filters.projectId);
    issueList.setSelectedStatus(view.filters.status);
    issueList.setSelectedPriority(view.filters.priority);
    issueList.setSearchQuery(view.filters.query);
    issueList.setDueFilter(view.filters.due);
    issueList.setActiveFilterTab(view.filters.tab);
  };

  const activeIssue = issueList.issues.find((issue) => issue.id === selectedIssueId);

  const openCreateModal = useCallback(() => setCreateModalOpen(true), []);
  const closeCreateModal = useCallback(() => setCreateModalOpen(false), []);
  const toggleShortcutsHelp = useCallback(() => setShortcutsHelpOpen((prev) => !prev), []);
  const closeShortcutsHelp = useCallback(() => setShortcutsHelpOpen(false), []);
  const closeStatsPanel = useCallback(() => setStatsPanelOpen(false), []);

  const { pendingShortcut } = useKeyboardShortcuts({
    issues: issueList.issues,
    focusedIndex: issueList.focusedIndex,
    setFocusedIndex: issueList.setFocusedIndex,
    selectedIssueId,
    activeIssue,
    selectIssue: setSelectedIssueId,
    currentUser: auth.currentUser,
    searchInputRef,
    createModalOpen,
    openCreateModal,
    closeCreateModal,
    shortcutsHelpOpen,
    toggleShortcutsHelp,
    closeShortcutsHelp,
    statsPanelOpen,
    closeStatsPanel,
    gitPanelOpen: gitSync.gitPanelOpen,
    closeGitPanel: gitSync.closeGitPanel,
    updateIssueField: actions.updateIssueField,
  });

  const handleLogout = async () => {
    await auth.logout();
    setSelectedIssueId(null);
  };

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await actions.createIssue();
    if (created) setCreateModalOpen(false);
  };

  if (workspace.loading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-canvas">
        <div className="flex h-10 w-10 animate-pulse items-center justify-center rounded-xl bg-accent font-mono text-lg font-bold text-accent-ink">
          V
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-faint">
          Loading workspace
        </p>
      </div>
    );
  }

  if (workspace.loadError) {
    return (
      <div className="flex h-screen items-center justify-center bg-canvas p-6 text-center">
        <div className="max-w-md space-y-4 rounded-xl border border-line bg-surface p-8">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-danger/30 bg-danger/10 text-danger">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <h1 className="text-base font-semibold text-ink">Vector could not reach the server</h1>
          <p className="text-sm text-faint">{workspace.loadError}</p>
          <button
            onClick={() => void workspace.loadDashboard()}
            className="rounded-md bg-accent px-4 py-2 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas text-ink lg:flex-row">
      <DashboardSidebar
        projects={workspace.projects}
        stats={stats}
        savedViews={savedViews}
        onApplyView={handleApplyView}
        onDeleteView={deleteView}
        onOpenStats={() => setStatsPanelOpen(true)}
        currentUser={auth.currentUser}
        loginDraft={auth.loginDraft}
        loginError={auth.loginError}
        authSubmitting={auth.authSubmitting}
        activeFilterTab={issueList.activeFilterTab}
        selectedProjectId={issueList.selectedProjectId}
        gitSyncing={gitSync.gitSyncing}
        backupExporting={backup.backupExporting}
        onLoginDraftChange={auth.setLoginDraft}
        onLogin={() => void auth.login()}
        onLogout={() => void handleLogout()}
        onFilterTabChange={issueList.setActiveFilterTab}
        onProjectSelect={issueList.setSelectedProjectId}
        onRunGitSync={() => void gitSync.runGitSync()}
        onExportBackup={() => void backup.exportBackup()}
        onOpenShortcuts={() => setShortcutsHelpOpen(true)}
      />

      <IssueWorkspace
        projects={workspace.projects}
        currentUser={auth.currentUser}
        filteredIssues={issueList.issues}
        issueListMeta={issueList.issueListMeta}
        issuesLoading={issueList.issuesLoading}
        safeFocusedIndex={issueList.focusedIndex}
        selectedIssueId={selectedIssueId}
        selectedProjectId={issueList.selectedProjectId}
        selectedStatus={issueList.selectedStatus}
        selectedPriority={issueList.selectedPriority}
        searchQuery={issueList.searchQuery}
        dueFilter={issueList.dueFilter}
        pendingShortcut={pendingShortcut}
        searchInputRef={searchInputRef}
        onSearchChange={issueList.setSearchQuery}
        onProjectFilterChange={issueList.setSelectedProjectId}
        onStatusFilterChange={issueList.setSelectedStatus}
        onPriorityFilterChange={issueList.setSelectedPriority}
        onDueFilterChange={issueList.setDueFilter}
        onSaveView={handleSaveView}
        onResetFilters={issueList.resetFilters}
        onCreateIssue={() => setCreateModalOpen(true)}
        onPageChange={(page) => void issueList.refreshIssues(page)}
        onSelectIssue={setSelectedIssueId}
      />

      {selectedIssueId && activeIssue && (
        <IssueDetailDrawer
          issue={activeIssue}
          users={workspace.users}
          currentUser={auth.currentUser}
          onClose={() => setSelectedIssueId(null)}
          onDelete={(issueId) => void actions.deleteIssue(issueId)}
          onUpdateField={(id, field, value) => void actions.updateIssueField(id, field, value)}
          onAddComment={actions.addComment}
          onEditComment={actions.editComment}
          onDeleteComment={(issueId, commentId) => void actions.deleteComment(issueId, commentId)}
        />
      )}

      {createModalOpen && (
        <CreateIssueModal
          draft={actions.newIssue}
          projects={workspace.projects}
          users={workspace.users}
          onDraftChange={actions.setNewIssue}
          onSubmit={handleCreateIssue}
          onClose={() => setCreateModalOpen(false)}
        />
      )}

      {shortcutsHelpOpen && (
        <KeyboardShortcutsModal onClose={() => setShortcutsHelpOpen(false)} />
      )}

      {statsPanelOpen && stats && (
        <StatsPanel stats={stats} onClose={closeStatsPanel} />
      )}

      {gitSync.gitPanelOpen && gitSync.gitSyncLog && (
        <GitSyncPanel log={gitSync.gitSyncLog} onClose={gitSync.closeGitPanel} />
      )}
    </div>
  );
}
