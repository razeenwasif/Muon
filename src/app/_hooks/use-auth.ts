"use client";

import { useCallback, useState } from "react";
import type { AuthSession, LoginDraft } from "@/app/_components/dashboard-types";
import { apiJson } from "@/lib/vector-api";
import type { User } from "@/lib/vector-domain";

// Owns the session state and login/logout flows previously inlined in
// page.tsx. setCurrentUser is exposed so the dashboard boot sequence can seed
// the session it fetched alongside projects and users.
export function useAuth() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loginDraft, setLoginDraft] = useState<LoginDraft>({
    email: "alice@muon.local",
    password: "",
  });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const login = useCallback(async () => {
    setAuthSubmitting(true);
    setLoginError(null);
    try {
      const session = await apiJson<AuthSession>("/api/auth/session", {
        method: "POST",
        body: JSON.stringify(loginDraft),
      });
      setCurrentUser(session.user);
      setLoginDraft((prev) => ({ ...prev, password: "" }));
      return session.user;
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Sign in failed.");
      return null;
    } finally {
      setAuthSubmitting(false);
    }
  }, [loginDraft]);

  const logout = useCallback(async () => {
    setAuthSubmitting(true);
    setLoginError(null);
    try {
      await apiJson<AuthSession>("/api/auth/session", { method: "DELETE" });
      setCurrentUser(null);
    } finally {
      setAuthSubmitting(false);
    }
  }, []);

  return {
    currentUser,
    setCurrentUser,
    loginDraft,
    setLoginDraft,
    loginError,
    authSubmitting,
    login,
    logout,
  };
}
