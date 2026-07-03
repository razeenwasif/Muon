"use client";

import React, { useCallback, useRef, useState } from "react";
import { DashboardSidebar } from "@/app/_components/dashboard-sidebar";
import { CreateIssueModal, GitSyncPanel, KeyboardShortcutsModal } from "@/app/_components/dashboard-modals";
import { IssueDetailDrawer } from "@/app/_components/issue-detail-drawer";
import { IssueWorkspace } from "@/app/_components/issue-workspace";
import { useAuth } from "@/app/_hooks/use-auth";
import { useBackupExport } from "@/app/_hooks/use-backup-export";
import { useGitSync } from "@/app/_hooks/use-git-sync";
import { useIssueActions } from "@/app/_hooks/use-issue-actions";
import { useIssueList } from "@/app/_hooks/use-issue-list";
import { useKeyboardShortcuts } from "@/app/_hooks/use-keyboard-shortcuts";
import { useWorkspaceData } from "@/app/_hooks/use-workspace-data";

// Structural rationale: this component previously owned every piece of
// dashboard state (~20 useState) plus fetching, auth, git sync, backup, and
// keyboard handling. Each concern now lives in a hook under src/app/_hooks;
// this file only wires them together and renders.
export default function Dashboard() {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [shortcutsHelpOpen, setShortcutsHelpOpen] = useState(false);

  const auth = useAuth();
  const workspace = useWorkspaceData({ onSessionUser: auth.setCurrentUser });
  const issueList = useIssueList({
    currentUser: auth.currentUser,
    ready: !workspace.loading,
  });
  const actions = useIssueActions({
    currentUser: auth.currentUser,
    projects: workspace.projects,
    currentPage: issueList.issueListMeta?.page ?? 1,
    refreshIssues: issueList.refreshIssues,
    refreshProjects: workspace.refreshProjects,
    onIssueDeleted: () => setSelectedIssueId(null),
  });
  const gitSync = useGitSync({
    currentUser: auth.currentUser,
    refreshAfterSync: actions.refreshAfterMutation,
  });
  const backup = useBackupExport({ currentUser: auth.currentUser });

  const activeIssue = issueList.issues.find((issue) => issue.id === selectedIssueId);

  const openCreateModal = useCallback(() => setCreateModalOpen(true), []);
  const closeCreateModal = useCallback(() => setCreateModalOpen(false), []);
  const toggleShortcutsHelp = useCallback(() => setShortcutsHelpOpen((prev) => !prev), []);
  const closeShortcutsHelp = useCallback(() => setShortcutsHelpOpen(false), []);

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
      <div className="flex h-screen items-center justify-center bg-[#090c15] text-sm text-gray-400">
        Loading Vector workspace...
      </div>
    );
  }

  if (workspace.loadError) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#090c15] p-6 text-center text-gray-300">
        <div className="max-w-md space-y-4">
          <h1 className="text-lg font-semibold text-white">Vector could not reach the server</h1>
          <p className="text-sm text-gray-500">{workspace.loadError}</p>
          <button
            onClick={() => void workspace.loadDashboard()}
            className="rounded bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#090c15] text-[#f3f4f6] lg:flex-row">
      <DashboardSidebar
        projects={workspace.projects}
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
        pendingShortcut={pendingShortcut}
        searchInputRef={searchInputRef}
        onSearchChange={issueList.setSearchQuery}
        onProjectFilterChange={issueList.setSelectedProjectId}
        onStatusFilterChange={issueList.setSelectedStatus}
        onPriorityFilterChange={issueList.setSelectedPriority}
        onResetFilters={issueList.resetFilters}
        onCreateIssue={() => setCreateModalOpen(true)}
        onPageChange={(page) => void issueList.refreshIssues(page)}
        onSelectIssue={setSelectedIssueId}
      />

      {selectedIssueId && activeIssue && (
        <IssueDetailDrawer
          issue={activeIssue}
          users={workspace.users}
          onClose={() => setSelectedIssueId(null)}
          onDelete={(issueId) => void actions.deleteIssue(issueId)}
          onUpdateField={(id, field, value) => void actions.updateIssueField(id, field, value)}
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

      {gitSync.gitPanelOpen && gitSync.gitSyncLog && (
        <GitSyncPanel log={gitSync.gitSyncLog} onClose={gitSync.closeGitPanel} />
      )}
    </div>
  );
}
