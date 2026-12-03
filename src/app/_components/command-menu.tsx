"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  BaryonGlyph,
  BranchIcon,
  ChartIcon,
  DownloadIcon,
  HelpIcon,
  LogoutIcon,
  PlusIcon,
  PriorityIcon,
  StatusIcon,
  TrashIcon,
  UserIcon,
} from "@/app/_components/icons";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/app/_components/issue-options";
import { Avatar, Modal, cx } from "@/app/_components/ui";
import { useWorkspace } from "@/app/_components/workspace-provider";
import { baryonActions } from "@/app/_data/baryon-store";

type Item = {
  id: string;
  label: string;
  icon: ReactNode;
  keys?: string[];
  run: () => void;
  // Keep the menu open (it moves to a sub-page instead).
  stay?: boolean;
};

type Section = { title: string; items: Item[] };
type Page = "root" | "status" | "priority" | "assign";

export function CommandMenu({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const ws = useWorkspace();
  const { contextIssue: issue, actions, auth, workspace, issueList } = ws;
  const [query, setQuery] = useState("");
  const [page, setPage] = useState<Page>("root");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const go = (href: string) => () => router.push(href);

  const sections = useMemo<Section[]>(() => {
    if (issue && page === "status") {
      return [{
        title: `Status for ${issue.id}`,
        items: STATUS_OPTIONS.map((o) => ({ id: o.value, label: o.label, icon: <StatusIcon status={o.value} />, keys: [o.key.toUpperCase()], run: () => void actions.updateIssueField(issue.id, "status", o.value) })),
      }];
    }
    if (issue && page === "priority") {
      return [{
        title: `Priority for ${issue.id}`,
        items: PRIORITY_OPTIONS.map((o) => ({ id: o.value, label: o.label, icon: <PriorityIcon priority={o.value} size={14} />, keys: [o.key.toUpperCase()], run: () => void actions.updateIssueField(issue.id, "priority", o.value) })),
      }];
    }
    if (issue && page === "assign") {
      return [{
        title: `Assign ${issue.id}`,
        items: [
          { id: "baryon", label: "Baryon", icon: <BaryonGlyph size={14} />, keys: ["B"], run: () => ws.openSendToBaryon(issue) },
          ...workspace.users.map((user) => ({ id: user.id, label: user.name, icon: <Avatar name={user.name} size={16} />, run: () => void actions.updateIssueField(issue.id, "assigneeId", user.id) })),
          { id: "none", label: "No assignee", icon: <UserIcon size={14} />, run: () => void actions.updateIssueField(issue.id, "assigneeId", null) },
        ],
      }];
    }

    const result: Section[] = [];
    if (issue) {
      result.push({
        title: `${issue.id} — ${issue.title}`,
        items: [
          { id: "status", label: "Change status…", icon: <StatusIcon status={issue.status} />, keys: ["S"], stay: true, run: () => setPage("status") },
          { id: "priority", label: "Change priority…", icon: <PriorityIcon priority={issue.priority} size={14} />, keys: ["P"], stay: true, run: () => setPage("priority") },
          { id: "assign", label: "Assign to…", icon: <UserIcon size={14} />, keys: ["A"], stay: true, run: () => setPage("assign") },
          { id: "baryon", label: "Send to Baryon…", icon: <BaryonGlyph size={14} />, keys: ["B"], run: () => ws.openSendToBaryon(issue) },
          {
            id: "branch",
            label: "Copy git branch name",
            icon: <BranchIcon size={14} />,
            keys: ["⌘", "⇧", "."],
            run: () => {
              const name = `${issue.id.toLowerCase()}-${issue.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32).replace(/-$/, "")}`;
              void navigator.clipboard?.writeText(name);
              baryonActions.toast(`Copied ${name}`);
            },
          },
          { id: "delete", label: "Delete issue", icon: <TrashIcon size={14} />, run: () => void actions.deleteIssue(issue.id) },
        ],
      });
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const matches = issueList.issues
        .filter((i) => i.id.toLowerCase().includes(q) || i.title.toLowerCase().includes(q))
        .slice(0, 6);
      if (matches.length) {
        result.push({
          title: "Issues",
          items: matches.map((i) => ({ id: i.id, label: `${i.id}  ${i.title}`, icon: <StatusIcon status={i.status} />, run: go(`/issues/${i.id}`) })),
        });
      }
    }

    result.push(
      {
        title: "Create",
        items: [{ id: "create", label: "Create new issue", icon: <PlusIcon size={14} />, keys: ["C"], run: () => auth.currentUser && ws.openOverlay("create"), stay: true }],
      },
      {
        title: "Navigation",
        items: [
          { id: "inbox", label: "Go to Needs you", icon: <ArrowRightIcon size={14} />, keys: ["G", "I"], run: go("/inbox") },
          { id: "mine", label: "Go to my issues", icon: <ArrowRightIcon size={14} />, keys: ["G", "M"], run: () => { issueList.setActiveFilterTab("assigned"); router.push("/"); } },
          { id: "all", label: "Go to all issues", icon: <ArrowRightIcon size={14} />, keys: ["G", "A"], run: () => { issueList.setActiveFilterTab("all"); router.push("/"); } },
          { id: "board", label: "Go to board", icon: <ArrowRightIcon size={14} />, keys: ["G", "B"], run: go("/board") },
          { id: "sessions", label: "Go to Baryon sessions", icon: <ArrowRightIcon size={14} />, keys: ["G", "S"], run: go("/sessions") },
          { id: "pulls", label: "Go to pull requests", icon: <ArrowRightIcon size={14} />, keys: ["G", "P"], run: go("/pulls") },
          { id: "plans", label: "Go to plans", icon: <ArrowRightIcon size={14} />, keys: ["G", "L"], run: go("/plans") },
        ],
      },
      {
        title: "Workspace",
        items: [
          { id: "stats", label: "Show workspace stats", icon: <ChartIcon size={14} />, run: () => ws.openOverlay("stats"), stay: true },
          { id: "git", label: "Sync local git", icon: <BranchIcon size={14} />, run: () => void ws.gitSync.runGitSync() },
          { id: "backup", label: "Export backup", icon: <DownloadIcon size={14} />, run: () => void ws.backup.exportBackup() },
          { id: "help", label: "Keyboard shortcuts", icon: <HelpIcon size={14} />, keys: ["?"], run: () => ws.openOverlay("shortcuts"), stay: true },
          ...(auth.currentUser ? [{ id: "logout", label: "Sign out", icon: <LogoutIcon size={14} />, run: () => void auth.logout() }] : []),
        ],
      }
    );

    if (!query.trim()) return result;
    const q = query.trim().toLowerCase();
    return result
      .map((section) => ({ ...section, items: section.title === "Issues" ? section.items : section.items.filter((item) => item.label.toLowerCase().includes(q)) }))
      .filter((section) => section.items.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issue, page, query, issueList.issues, workspace.users, auth.currentUser]);

  const flat = sections.flatMap((section) => section.items);
  const safeActive = Math.min(active, Math.max(0, flat.length - 1));

  const run = (item: Item | undefined) => {
    if (!item) return;
    item.run();
    if (item.stay) {
      setQuery("");
      setActive(0);
      return;
    }
    onClose();
  };

  // Items that open another overlay replace this one; others close it.
  const runFromList = (item: Item | undefined) => {
    if (item && item.stay && item.id !== "status" && item.id !== "priority" && item.id !== "assign") {
      item.run();
      return;
    }
    run(item);
  };

  let index = -1;

  return (
    <Modal label="Command menu" onClose={onClose} width={640}>
      {issue && (
        <div className="px-4 pt-3">
          <span className="inline-flex h-[22px] max-w-full items-center truncate rounded bg-overlay px-2 text-xs text-muted">
            {issue.id} — {issue.title}
          </span>
        </div>
      )}
      <input
        autoFocus
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((i) => Math.min(flat.length - 1, i + 1));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((i) => Math.max(0, i - 1));
          } else if (event.key === "Enter") {
            event.preventDefault();
            runFromList(flat[safeActive]);
          } else if (event.key === "Backspace" && !query && page !== "root") {
            setPage("root");
          }
        }}
        placeholder={page === "root" ? "Type a command or search…" : "Pick one…"}
        aria-label="Type a command or search"
        className="h-[52px] w-full border-b border-line bg-transparent px-4 text-base text-ink placeholder:text-ghost focus:outline-none"
      />
      <div ref={listRef} className="max-h-[440px] overflow-y-auto p-1.5">
        {sections.length === 0 && <div className="px-3 py-6 text-center text-[13px] text-faint">Nothing matches “{query}”</div>}
        {sections.map((section) => (
          <div key={section.title}>
            <div className="truncate px-2.5 pb-1 pt-2.5 text-xs font-medium text-faint">{section.title}</div>
            {section.items.map((item) => {
              index += 1;
              const myIndex = index;
              return (
                <button
                  type="button"
                  key={`${section.title}-${item.id}`}
                  onMouseEnter={() => setActive(myIndex)}
                  onClick={() => runFromList(item)}
                  className={cx(
                    "flex h-10 w-full cursor-pointer items-center gap-3 rounded-[7px] px-2.5 text-left text-sm",
                    myIndex === safeActive ? "bg-[#222328] text-ink" : "text-soft"
                  )}
                >
                  <span className="flex w-4 shrink-0 justify-center text-muted">{item.icon}</span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.keys && (
                    <span className="flex gap-1">
                      {item.keys.map((key) => <span key={key} className="kbd">{key}</span>)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex h-9 shrink-0 items-center gap-3.5 border-t border-line px-4 text-xs text-faint">
        <span>↑↓ to move</span>
        <span>↵ to pick</span>
        {page !== "root" && <span>⌫ to go back</span>}
        <span>esc to close</span>
      </div>
    </Modal>
  );
}
