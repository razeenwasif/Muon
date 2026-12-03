"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CommandMenu } from "@/app/_components/command-menu";
import { CreateIssueModal } from "@/app/_components/create-issue-modal";
import { GitSyncPanel, ShortcutsModal, StatsModal } from "@/app/_components/dialogs";
import { ListIcon, MuonMark } from "@/app/_components/icons";
import { SendToBaryonModal } from "@/app/_components/send-to-baryon-modal";
import { Sidebar } from "@/app/_components/sidebar";
import { Button } from "@/app/_components/ui";
import { WorkspaceProvider, useWorkspace } from "@/app/_components/workspace-provider";
import { useBaryon } from "@/app/_data/baryon-store";
import { FOCUS_SEARCH_EVENT, KeymapContext, isTypingTarget, resolveKey, type Keymap, type KeymapRegistry } from "@/app/_hooks/use-hotkeys";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <Shell>{children}</Shell>
    </WorkspaceProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const ws = useWorkspace();
  const { workspace, overlay, openOverlay, closeOverlay, auth, issueList } = ws;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  // Close the phone drawer whenever the route changes.
  const [navPath, setNavPath] = useState(pathname);
  if (navPath !== pathname) {
    setNavPath(pathname);
    setMobileNavOpen(false);
  }

  // Layered keymaps: the shell's own at the bottom, pages on top.
  const layersRef = useRef<Array<{ current: Keymap }>>([]);
  const registry = useMemo<KeymapRegistry>(() => ({
    register: (map) => {
      layersRef.current = [...layersRef.current, map];
      return () => {
        layersRef.current = layersRef.current.filter((layer) => layer !== map);
      };
    },
  }), []);

  const shellKeys = useRef<Keymap>({});
  const pendingRef = useRef<string | null>(null);
  const overlayRef = useRef(overlay);

  useEffect(() => {
    overlayRef.current = overlay;
    shellKeys.current = {
    c: () => auth.currentUser && openOverlay("create"),
    "?": () => openOverlay("shortcuts"),
    "/": () => {
      if (pathname !== "/") router.push("/");
      window.setTimeout(() => window.dispatchEvent(new Event(FOCUS_SEARCH_EVENT)), 50);
    },
    "g i": () => router.push("/inbox"),
    "g m": () => {
      issueList.setActiveFilterTab("assigned");
      router.push("/");
    },
    "g a": () => {
      issueList.setActiveFilterTab("all");
      router.push("/");
    },
    "g b": () => router.push("/board"),
    "g s": () => router.push("/sessions"),
    "g p": () => router.push("/pulls"),
    "g l": () => router.push("/plans"),
    };
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openOverlay(overlayRef.current === "command" ? null : "command");
        return;
      }
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target) || overlayRef.current) return;

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === "Escape" && pendingRef.current) {
        pendingRef.current = null;
        setPending(null);
        return;
      }
      const layers = [shellKeys.current, ...layersRef.current.map((layer) => layer.current)];
      const result = resolveKey(layers, pendingRef.current, key);
      pendingRef.current = result.pending;
      setPending(result.pending);
      if (result.handler) {
        event.preventDefault();
        result.handler();
      } else if (result.pending) {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openOverlay]);

  // A pending sequence expires after a moment, like Linear's.
  useEffect(() => {
    if (!pending) return;
    const timeout = window.setTimeout(() => {
      pendingRef.current = null;
      setPending(null);
    }, 1500);
    return () => window.clearTimeout(timeout);
  }, [pending]);

  if (workspace.loading) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-canvas">
        <div className="animate-pulse-dot"><MuonMark size={36} tile /></div>
        <p className="text-xs text-faint">Loading workspace</p>
      </div>
    );
  }

  if (workspace.loadError) {
    return (
      <div className="flex h-dvh items-center justify-center bg-canvas p-6 text-center">
        <div className="flex max-w-sm flex-col items-center gap-3">
          <MuonMark size={36} tile />
          <h1 className="text-base font-semibold">Muon couldn’t reach its server</h1>
          <p className="text-[13px] text-faint">{workspace.loadError}</p>
          <Button variant="primary" onClick={() => void workspace.loadDashboard()}>Try again</Button>
        </div>
      </div>
    );
  }

  return (
    <KeymapContext.Provider value={registry}>
      <div className="flex h-dvh flex-col bg-canvas text-ink md:flex-row">
        {/* Phone: a top bar opens the sidebar as a drawer. */}
        <div className="flex h-11 shrink-0 items-center gap-2 px-3 md:hidden">
          <button
            type="button"
            aria-label="Open navigation"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((open) => !open)}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-hover"
          >
            <ListIcon />
          </button>
          <MuonMark size={18} />
          <span className="font-semibold">Muon</span>
        </div>

        <aside
          className={`${mobileNavOpen ? "fixed inset-0 top-11 z-30 flex" : "hidden"} w-full shrink-0 bg-canvas md:static md:flex md:w-[244px]`}
        >
          <Sidebar />
        </aside>

        <main className="mx-2 mb-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-panel md:my-2 md:ml-0">
          {children}
        </main>
      </div>

      {pending && (
        <div className="animate-pop fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-line-strong bg-raised px-3 py-2 text-xs text-muted shadow-xl shadow-black/50">
          <span className="kbd">{pending.toUpperCase()}</span>
          then…
        </div>
      )}

      {overlay === "command" && <CommandMenu onClose={closeOverlay} />}
      {overlay === "create" && <CreateIssueModal onClose={closeOverlay} />}
      {overlay === "shortcuts" && <ShortcutsModal onClose={closeOverlay} />}
      {overlay === "stats" && ws.stats && <StatsModal stats={ws.stats} onClose={closeOverlay} />}
      {ws.sendTarget && <SendToBaryonModal issue={ws.sendTarget} onClose={ws.closeSendToBaryon} />}
      {ws.gitSync.gitPanelOpen && ws.gitSync.gitSyncLog && (
        <GitSyncPanel log={ws.gitSync.gitSyncLog} onClose={ws.gitSync.closeGitPanel} />
      )}
      <Toasts />
    </KeymapContext.Provider>
  );
}

function Toasts() {
  const { toasts } = useBaryon();
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="animate-rise rounded-lg border border-line-strong bg-raised px-3.5 py-2 text-xs text-soft shadow-xl shadow-black/60">
          {toast.text}
        </div>
      ))}
    </div>
  );
}
