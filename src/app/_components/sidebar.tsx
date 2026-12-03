"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import {
  BoardIcon,
  BaryonGlyph,
  BookmarkIcon,
  CalendarIcon,
  ChevronDownIcon,
  ComposeIcon,
  HelpIcon,
  InboxIcon,
  IssuesIcon,
  MuonMark,
  PlanIcon,
  PullRequestIcon,
  RunIcon,
  SearchIcon,
  TargetIcon,
  CloseIcon,
} from "@/app/_components/icons";
import { Avatar, Dot, ProjectTile, cx, toneDot } from "@/app/_components/ui";
import { useWorkspace } from "@/app/_components/workspace-provider";
import { SESSION_TONE, needsYou, runningSessions, useBaryon } from "@/app/_data/baryon-store";

function NavItem({
  href,
  onClick,
  active,
  icon,
  children,
  trailing,
  indent,
}: {
  href?: string;
  onClick?: () => void;
  active?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  trailing?: ReactNode;
  indent?: boolean;
}) {
  const className = cx(
    "flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-2 text-left text-[13px] transition-colors",
    indent && "pl-[30px]",
    active ? "bg-overlay text-ink" : "text-soft hover:bg-hover hover:text-ink"
  );
  const content = (
    <>
      {icon && <span className="flex w-4 shrink-0 justify-center text-faint">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {trailing}
    </>
  );
  if (href) {
    return (
      <Link href={href} onClick={onClick} aria-current={active ? "page" : undefined} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <div className="flex h-[30px] items-end px-2 pb-1.5 text-xs font-medium text-faint">{children}</div>;
}

const Count = ({ children }: { children: ReactNode }) => (
  <span className="rounded bg-overlay px-1.5 py-px text-[11px] font-medium text-muted">{children}</span>
);

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { auth, workspace, issueList, savedViews, applyView, openOverlay } = useWorkspace();
  const baryon = useBaryon();
  const inboxCount = needsYou(baryon).length;
  const running = runningSessions(baryon);
  const queued = baryon.sessions.filter((s) => s.state === "queued");
  const openPulls = baryon.pulls.filter((p) => p.state === "open").length;

  const onIssues = pathname === "/";
  const showAll = () => {
    issueList.setActiveFilterTab("all");
    issueList.setSelectedProjectId(null);
  };

  return (
    <nav aria-label="Main" className="flex h-full w-full flex-col gap-px overflow-y-auto px-2 pb-2 pt-2.5">
      <div className="titlebar-spacer app-drag shrink-0" />
      <div className="mb-1.5 flex h-8 items-center gap-1 pl-1.5 pr-0.5">
        <button
          type="button"
          className="-ml-1.5 flex h-7 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-1.5 font-semibold text-ink hover:bg-hover"
          onClick={() => openOverlay("command")}
        >
          <MuonMark size={20} />
          <span>Muon</span>
          <ChevronDownIcon size={12} className="text-faint" />
        </button>
        <button
          type="button"
          aria-label="Search"
          title="Search  ⌘K"
          onClick={() => openOverlay("command")}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink"
        >
          <SearchIcon />
        </button>
        <button
          type="button"
          aria-label="New issue"
          title="New issue  C"
          disabled={!auth.currentUser}
          onClick={() => openOverlay("create")}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-overlay text-ink hover:bg-[#23252a] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ComposeIcon size={15} />
        </button>
      </div>

      <NavItem
        href="/inbox"
        active={pathname === "/inbox"}
        icon={<InboxIcon />}
        trailing={inboxCount > 0 && <span className="rounded bg-warn px-1.5 py-px text-[11px] font-semibold text-[#08090a]">{inboxCount}</span>}
      >
        Needs you
      </NavItem>
      <NavItem
        href="/"
        active={onIssues && issueList.activeFilterTab !== "all"}
        onClick={() => {
          issueList.setActiveFilterTab("assigned");
          issueList.setSelectedProjectId(null);
        }}
        icon={<TargetIcon />}
      >
        My issues
      </NavItem>

      <SectionTitle>Baryon</SectionTitle>
      <NavItem href="/sessions" active={pathname === "/sessions"} icon={<BaryonGlyph />} trailing={<span className="text-[11px] text-faint">{running.length} of 3</span>}>
        Sessions
      </NavItem>
      {[...running, ...queued.slice(0, 1)].map((session) => (
        <NavItem
          key={session.id}
          indent
          href={`/issues/${session.issueId}`}
          active={pathname === `/issues/${session.issueId}`}
          trailing={<span className="text-[11px] text-faint">{session.state === "queued" ? "queued" : session.issueId}</span>}
        >
          <span className="flex min-w-0 items-center gap-2">
            {session.state === "queued" ? (
              <span className="h-[7px] w-[7px] shrink-0 rounded-full border-[1.5px] border-ghost" />
            ) : (
              <Dot color={toneDot(SESSION_TONE[session.state])} pulse={session.state === "working"} />
            )}
            <span className="truncate">{session.issueTitle}</span>
          </span>
        </NavItem>
      ))}

      <SectionTitle>Neutrino</SectionTitle>
      <NavItem href="/pulls" active={pathname.startsWith("/pulls")} icon={<PullRequestIcon />} trailing={openPulls > 0 && <Count>{openPulls}</Count>}>
        Pull requests
      </NavItem>
      <NavItem href="/runs" active={pathname === "/runs"} icon={<RunIcon />} trailing={<Dot color="var(--color-ok)" />}>
        Runs
      </NavItem>

      <SectionTitle>Your projects</SectionTitle>
      {workspace.projects.map((project) => {
        const expanded = issueList.selectedProjectId === project.id;
        return (
          <div key={project.id} className="flex flex-col gap-px">
            <NavItem
              href="/"
              onClick={() => {
                issueList.setActiveFilterTab("all");
                issueList.setSelectedProjectId(project.id);
              }}
              active={onIssues && expanded && pathname === "/"}
              icon={<ProjectTile projectId={project.id} />}
              trailing={<span className="text-[11px] tabular-nums text-faint">{project.counts.total}</span>}
            >
              {project.name}
            </NavItem>
            {expanded && (
              <>
                <NavItem indent href="/" active={pathname === "/"} icon={<IssuesIcon size={14} />}>Issues</NavItem>
                <NavItem indent href="/board" active={pathname === "/board"} icon={<BoardIcon size={14} />}>Board</NavItem>
                <NavItem indent href="/plans" active={pathname.startsWith("/plans")} icon={<PlanIcon size={14} />}>Plans</NavItem>
              </>
            )}
          </div>
        );
      })}
      {!issueList.selectedProjectId && (
        <>
          <NavItem href="/" onClick={showAll} active={onIssues && issueList.activeFilterTab === "all"} icon={<IssuesIcon />}>All issues</NavItem>
          <NavItem href="/board" active={pathname === "/board"} icon={<BoardIcon />}>Board</NavItem>
          <NavItem href="/plans" active={pathname.startsWith("/plans")} icon={<PlanIcon />}>Plans</NavItem>
        </>
      )}

      <SectionTitle>Saved views</SectionTitle>
      <NavItem
        onClick={() => {
          issueList.resetFilters();
          issueList.setDueFilter("soon");
          router.push("/");
        }}
        icon={<CalendarIcon size={14} />}
      >
        Due this week
      </NavItem>
      {savedViews.savedViews.map((view) => (
        <div key={view.id} className="group relative">
          <NavItem onClick={() => applyView(view)} icon={<BookmarkIcon size={14} />}>{view.name}</NavItem>
          <button
            type="button"
            aria-label={`Delete saved view ${view.name}`}
            onClick={() => savedViews.deleteView(view.id)}
            className="absolute right-1 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-ghost opacity-0 hover:text-danger-ink focus-visible:opacity-100 group-hover:opacity-100"
          >
            <CloseIcon size={11} />
          </button>
        </div>
      ))}

      <div className="flex-1" />

      <NavItem onClick={() => openOverlay("shortcuts")} icon={<HelpIcon />} trailing={<span className="rounded border border-line-strong px-1.5 text-[11px] text-faint">?</span>}>
        Help &amp; shortcuts
      </NavItem>
      <div className="mt-1 flex h-10 items-center gap-2 border-t border-transparent px-2">
        {auth.currentUser ? (
          <>
            <Avatar name={auth.currentUser.name} size={20} />
            <span className="min-w-0 flex-1 truncate text-ink-2">{auth.currentUser.name}</span>
            <button
              type="button"
              disabled={auth.authSubmitting}
              onClick={() => void auth.logout()}
              className="cursor-pointer text-xs text-faint hover:text-ink"
            >
              Sign out
            </button>
          </>
        ) : (
          <Link href="/login" className="flex h-7 flex-1 items-center justify-center rounded-md bg-ink text-xs font-semibold text-[#08090a] hover:bg-white">
            Sign in
          </Link>
        )}
      </div>
    </nav>
  );
}
