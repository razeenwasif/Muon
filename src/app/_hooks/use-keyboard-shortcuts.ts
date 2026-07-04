"use client";

import { useEffect, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import type { IssueFieldUpdater, PendingShortcut } from "@/app/_components/dashboard-types";
import {
  getNextFocusedIndex,
  getPriorityForShortcutKey,
  getStatusForShortcutKey,
  type Issue,
  type User,
} from "@/lib/vector-domain";

type KeyboardShortcutOptions = {
  issues: Issue[];
  focusedIndex: number;
  setFocusedIndex: Dispatch<SetStateAction<number>>;
  selectedIssueId: string | null;
  activeIssue: Issue | undefined;
  selectIssue: (id: string | null) => void;
  currentUser: User | null;
  searchInputRef: RefObject<HTMLInputElement | null>;
  createModalOpen: boolean;
  openCreateModal: () => void;
  closeCreateModal: () => void;
  shortcutsHelpOpen: boolean;
  toggleShortcutsHelp: () => void;
  closeShortcutsHelp: () => void;
  statsPanelOpen: boolean;
  closeStatsPanel: () => void;
  gitPanelOpen: boolean;
  closeGitPanel: () => void;
  updateIssueField: IssueFieldUpdater;
};

// Owns the global keydown handling and the two-step "s"/"p" shortcut state.
// Kept as one handler (rather than per-key hooks) because key precedence —
// typing guard, armed shortcut, navigation, Escape stack — is a single
// decision sequence.
export function useKeyboardShortcuts({
  issues,
  focusedIndex,
  setFocusedIndex,
  selectedIssueId,
  activeIssue,
  selectIssue,
  currentUser,
  searchInputRef,
  createModalOpen,
  openCreateModal,
  closeCreateModal,
  shortcutsHelpOpen,
  toggleShortcutsHelp,
  closeShortcutsHelp,
  statsPanelOpen,
  closeStatsPanel,
  gitPanelOpen,
  closeGitPanel,
  updateIssueField,
}: KeyboardShortcutOptions) {
  const [pendingShortcut, setPendingShortcut] = useState<PendingShortcut>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isTyping =
        activeEl?.tagName === "INPUT" ||
        activeEl?.tagName === "TEXTAREA" ||
        (activeEl as HTMLElement)?.isContentEditable;

      if (isTyping) {
        // Allow escaping search focus with Escape
        if (e.key === "Escape" && activeEl === searchInputRef.current) {
          searchInputRef.current?.blur();
        }
        return;
      }

      if (pendingShortcut) {
        e.preventDefault();
        const key = e.key.toLowerCase();
        if (key === "escape") {
          setPendingShortcut(null);
          return;
        }

        if (selectedIssueId && activeIssue) {
          if (pendingShortcut === "status") {
            const newStatus = getStatusForShortcutKey(key);
            if (newStatus) {
              void updateIssueField(selectedIssueId, "status", newStatus);
            }
          }

          if (pendingShortcut === "priority") {
            const newPriority = getPriorityForShortcutKey(key);
            if (newPriority) {
              void updateIssueField(selectedIssueId, "priority", newPriority);
            }
          }
        }

        setPendingShortcut(null);
        return;
      }

      // Keyboard Navigation
      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIndex((prev) => getNextFocusedIndex(prev, "down", issues.length));
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIndex((prev) => getNextFocusedIndex(prev, "up", issues.length));
      } else if (e.key === "Enter" || e.key === "o") {
        e.preventDefault();
        if (issues[focusedIndex]) {
          selectIssue(issues[focusedIndex].id);
        }
      } else if (e.key === "Escape" || e.key === "Backspace") {
        // Escape closes the topmost layer only, in a fixed stacking order.
        if (createModalOpen) {
          closeCreateModal();
        } else if (shortcutsHelpOpen) {
          closeShortcutsHelp();
        } else if (statsPanelOpen) {
          closeStatsPanel();
        } else if (gitPanelOpen) {
          closeGitPanel();
        } else if (selectedIssueId) {
          selectIssue(null);
        }
      }

      // Action Keys
      else if (e.key === "c" || e.key === "n") {
        e.preventDefault();
        if (currentUser) openCreateModal();
      } else if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "?") {
        e.preventDefault();
        toggleShortcutsHelp();
      }

      if (selectedIssueId && activeIssue) {
        if (e.key === "s") {
          e.preventDefault();
          setPendingShortcut("status");
        }

        if (e.key === "p") {
          e.preventDefault();
          setPendingShortcut("priority");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeIssue,
    closeCreateModal,
    closeGitPanel,
    closeShortcutsHelp,
    createModalOpen,
    currentUser,
    focusedIndex,
    gitPanelOpen,
    issues,
    openCreateModal,
    pendingShortcut,
    searchInputRef,
    closeStatsPanel,
    selectIssue,
    selectedIssueId,
    setFocusedIndex,
    shortcutsHelpOpen,
    statsPanelOpen,
    toggleShortcutsHelp,
    updateIssueField,
  ]);

  return { pendingShortcut };
}
