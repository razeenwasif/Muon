"use client";

import { useCallback, useEffect, useState } from "react";
import type { FilterTab } from "@/app/_components/dashboard-types";
import { apiJson } from "@/lib/vector-api";
import {
  DUE_SOON_WINDOW_DAYS,
  type DueFilter,
  type Issue,
  type IssueListMeta,
  type IssueListResponse,
  type Priority,
  type Status,
  type User,
} from "@/lib/vector-domain";

export const ISSUE_PAGE_SIZE = 50;

type IssueListRequest = {
  activeFilterTab: FilterTab;
  currentUserId: string | null;
  selectedProjectId: string | null;
  selectedStatus: Status | null;
  selectedPriority: Priority | null;
  searchQuery: string;
  dueFilter: DueFilter;
  page: number;
};

const buildIssueListUrl = ({
  activeFilterTab,
  currentUserId,
  selectedProjectId,
  selectedStatus,
  selectedPriority,
  searchQuery,
  dueFilter,
  page,
}: IssueListRequest) => {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(ISSUE_PAGE_SIZE),
  });

  if (selectedProjectId) params.set("projectId", selectedProjectId);
  if (selectedStatus) params.set("status", selectedStatus);
  if (selectedPriority) params.set("priority", selectedPriority);
  if (searchQuery.trim()) params.set("query", searchQuery.trim());
  if (dueFilter === "overdue") params.set("overdueOnly", "true");
  if (dueFilter === "soon") {
    // Due within the window (overdue included), open issues only.
    params.set("dueBefore", new Date(Date.now() + DUE_SOON_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString());
    params.set("activeOnly", "true");
  }
  if ((activeFilterTab === "assigned" || activeFilterTab === "my-active") && currentUserId) {
    params.set("assigneeId", currentUserId);
  }
  if (activeFilterTab === "my-active") params.set("activeOnly", "true");

  return `/api/issues?${params.toString()}`;
};

const EMPTY_LIST_META: IssueListMeta = {
  total: 0,
  page: 1,
  pageSize: ISSUE_PAGE_SIZE,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

type IssueListOptions = {
  currentUser: User | null;
  // False while the dashboard boot load is still running; the list waits for
  // it so the first fetch can include the session-dependent filter tabs.
  ready: boolean;
};

// Owns the server-driven issue list: filters, search, pagination, and the
// keyboard focus index that must stay in bounds as results change.
export function useIssueList({ currentUser, ready }: IssueListOptions) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [issueListMeta, setIssueListMeta] = useState<IssueListMeta | null>(null);
  const [issuesLoading, setIssuesLoading] = useState(false);

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<Status | null>(null);
  const [selectedPriority, setSelectedPriority] = useState<Priority | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dueFilter, setDueFilter] = useState<DueFilter>("any");
  const [activeFilterTab, setActiveFilterTab] = useState<FilterTab>("all");

  const [focusedIndex, setFocusedIndex] = useState(0);

  const refreshIssues = useCallback(async (page = 1) => {
    if ((activeFilterTab === "assigned" || activeFilterTab === "my-active") && !currentUser) {
      setIssues([]);
      setIssueListMeta(EMPTY_LIST_META);
      setFocusedIndex(0);
      return;
    }

    setIssuesLoading(true);
    try {
      const response = await apiJson<IssueListResponse>(buildIssueListUrl({
        activeFilterTab,
        currentUserId: currentUser?.id ?? null,
        selectedProjectId,
        selectedStatus,
        selectedPriority,
        searchQuery,
        dueFilter,
        page,
      }));
      setIssues(response.data);
      setIssueListMeta(response.meta);
      setFocusedIndex(0);
    } finally {
      setIssuesLoading(false);
    }
  }, [
    activeFilterTab,
    currentUser,
    dueFilter,
    searchQuery,
    selectedPriority,
    selectedProjectId,
    selectedStatus,
  ]);

  useEffect(() => {
    if (!ready) return;
    const timeout = window.setTimeout(() => {
      void refreshIssues(1);
    }, searchQuery ? 180 : 0);
    return () => window.clearTimeout(timeout);
  }, [ready, refreshIssues, searchQuery]);

  const resetFilters = useCallback(() => {
    setSelectedProjectId(null);
    setSelectedStatus(null);
    setSelectedPriority(null);
    setSearchQuery("");
    setDueFilter("any");
  }, []);

  const safeFocusedIndex = issues.length === 0
    ? 0
    : Math.min(focusedIndex, issues.length - 1);

  return {
    issues,
    issueListMeta,
    issuesLoading,
    refreshIssues,
    selectedProjectId,
    setSelectedProjectId,
    selectedStatus,
    setSelectedStatus,
    selectedPriority,
    setSelectedPriority,
    searchQuery,
    setSearchQuery,
    dueFilter,
    setDueFilter,
    activeFilterTab,
    setActiveFilterTab,
    focusedIndex: safeFocusedIndex,
    setFocusedIndex,
    resetFilters,
  };
}
