"use client";

import { useCallback, useEffect, useState } from "react";
import type { AuthSession } from "@/app/_components/dashboard-types";
import { apiJson } from "@/lib/vector-api";
import type { Project, User } from "@/lib/vector-domain";

type WorkspaceDataOptions = {
  // Invoked with the session user once the boot fetch completes, so the auth
  // hook can own session state without owning the boot sequence.
  onSessionUser: (user: User | null) => void;
};

// Owns the reference data every dashboard view needs: projects (with counts),
// users, and the initial boot load.
export function useWorkspaceData({ onSessionUser }: WorkspaceDataOptions) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshProjects = useCallback(async () => {
    setProjects(await apiJson<Project[]>("/api/projects"));
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [nextProjects, nextUsers] = await Promise.all([
        apiJson<Project[]>("/api/projects"),
        apiJson<User[]>("/api/users"),
      ]);
      const session = await apiJson<AuthSession>("/api/auth/session");
      setProjects(nextProjects);
      setUsers(nextUsers);
      onSessionUser(session.user);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Failed to load Vector data.");
    } finally {
      setLoading(false);
    }
  }, [onSessionUser]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadDashboard();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadDashboard]);

  return { projects, users, loading, loadError, loadDashboard, refreshProjects };
}
