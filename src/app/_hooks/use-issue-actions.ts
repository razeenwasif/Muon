"use client";

import { useCallback, useState } from "react";
import type { NewIssueDraft } from "@/app/_components/dashboard-types";
import { apiJson } from "@/lib/vector-api";
import {
  PRIORITY,
  STATUS,
  type Issue,
  type IssueUpdateField,
  type Project,
  type User,
} from "@/lib/vector-domain";

const createEmptyDraft = (projectId: string): NewIssueDraft => ({
  title: "",
  description: "",
  projectId,
  assigneeId: "",
  priority: PRIORITY.NO_PRIORITY,
  status: STATUS.TODO,
  dueDate: "",
});

type IssueActionsOptions = {
  currentUser: User | null;
  projects: Project[];
  // Page to return to after a mutation, so edits don't reset pagination.
  currentPage: number;
  refreshIssues: (page?: number) => Promise<void>;
  refreshProjects: () => Promise<void>;
  refreshStats: () => Promise<void>;
  // Called as soon as the server confirms a delete, before the refetch, so
  // the caller can close the detail drawer without waiting on the refresh.
  onIssueDeleted: (id: string) => void;
};

// Owns issue create/update/delete and the create-modal draft. Every mutation
// refetches both the issue page and the project counts the sidebar displays.
export function useIssueActions({
  currentUser,
  projects,
  currentPage,
  refreshIssues,
  refreshProjects,
  refreshStats,
  onIssueDeleted,
}: IssueActionsOptions) {
  // The draft always starts with a project id; if it is ever cleared,
  // createIssue falls back to the first loaded project at submit time.
  const [newIssue, setNewIssue] = useState<NewIssueDraft>(createEmptyDraft("VEC"));

  const refreshAfterMutation = useCallback(async () => {
    await Promise.all([refreshIssues(currentPage), refreshProjects(), refreshStats()]);
  }, [currentPage, refreshIssues, refreshProjects, refreshStats]);

  const updateIssueField = useCallback(async (
    id: string,
    field: IssueUpdateField,
    value: string | null
  ) => {
    if (!currentUser) {
      alert("Sign in before editing issues.");
      return;
    }

    await apiJson<Issue>(`/api/issues/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ [field]: value }),
    });
    await refreshAfterMutation();
  }, [currentUser, refreshAfterMutation]);

  const deleteIssue = useCallback(async (id: string) => {
    if (!currentUser) {
      alert("Sign in before deleting issues.");
      return;
    }
    if (!confirm(`Are you sure you want to delete issue ${id}?`)) return;

    await apiJson<{ success: true }>(`/api/issues/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    onIssueDeleted(id);
    await refreshAfterMutation();
  }, [currentUser, onIssueDeleted, refreshAfterMutation]);

  const addComment = useCallback(async (id: string, body: string) => {
    if (!currentUser) {
      alert("Sign in before commenting.");
      return;
    }

    await apiJson<Issue>(`/api/issues/${encodeURIComponent(id)}/comments`, {
      method: "POST",
      body: JSON.stringify({ body }),
    });
    await refreshAfterMutation();
  }, [currentUser, refreshAfterMutation]);

  const editComment = useCallback(async (issueId: string, commentId: string, body: string) => {
    if (!currentUser) {
      alert("Sign in before editing comments.");
      return;
    }

    await apiJson<Issue>(
      `/api/issues/${encodeURIComponent(issueId)}/comments/${encodeURIComponent(commentId)}`,
      { method: "PUT", body: JSON.stringify({ body }) }
    );
    await refreshAfterMutation();
  }, [currentUser, refreshAfterMutation]);

  const deleteComment = useCallback(async (issueId: string, commentId: string) => {
    if (!currentUser) {
      alert("Sign in before deleting comments.");
      return;
    }
    if (!confirm("Delete this comment?")) return;

    await apiJson<Issue>(
      `/api/issues/${encodeURIComponent(issueId)}/comments/${encodeURIComponent(commentId)}`,
      { method: "DELETE" }
    );
    await refreshAfterMutation();
  }, [currentUser, refreshAfterMutation]);

  // Returns true when the issue was created, so the caller knows to close
  // the create modal.
  const createIssue = useCallback(async () => {
    if (!currentUser) {
      alert("Sign in before creating issues.");
      return false;
    }

    const projectId = newIssue.projectId || projects[0]?.id || "VEC";
    await apiJson<Issue>("/api/issues", {
      method: "POST",
      body: JSON.stringify({
        title: newIssue.title.trim(),
        description: newIssue.description || null,
        status: newIssue.status,
        priority: newIssue.priority,
        projectId,
        assigneeId: newIssue.assigneeId || null,
        dueDate: newIssue.dueDate || null,
      }),
    });

    await Promise.all([refreshIssues(1), refreshProjects(), refreshStats()]);
    setNewIssue(createEmptyDraft(projectId));
    return true;
  }, [currentUser, newIssue, projects, refreshIssues, refreshProjects, refreshStats]);

  return {
    newIssue,
    setNewIssue,
    updateIssueField,
    deleteIssue,
    createIssue,
    addComment,
    editComment,
    deleteComment,
    refreshAfterMutation,
  };
}
