import type { FilterTab, LoginDraft } from "@/app/_components/dashboard-types";
import type { IssueStats, Project, SavedView, User } from "@/lib/vector-domain";

type DashboardSidebarProps = {
  projects: Project[];
  stats: IssueStats | null;
  savedViews: SavedView[];
  onApplyView: (view: SavedView) => void;
  onDeleteView: (id: string) => void;
  onOpenStats: () => void;
  currentUser: User | null;
  loginDraft: LoginDraft;
  loginError: string | null;
  authSubmitting: boolean;
  activeFilterTab: FilterTab;
  selectedProjectId: string | null;
  gitSyncing: boolean;
  backupExporting: boolean;
  onLoginDraftChange: (draft: LoginDraft) => void;
  onLogin: () => void;
  onLogout: () => void;
  onFilterTabChange: (tab: FilterTab) => void;
  onProjectSelect: (projectId: string | null) => void;
  onRunGitSync: () => void;
  onExportBackup: () => void;
  onOpenShortcuts: () => void;
};

// Small preset palette for project monograms; index-stable so a project keeps
// its tint between renders without per-project config.
const PROJECT_TINTS = [
  "bg-status-todo/15 text-status-todo",
  "bg-status-progress/15 text-status-progress",
  "bg-status-done/15 text-status-done",
  "bg-status-canceled/15 text-status-canceled",
];

function NavButton({
  active,
  onClick,
  icon,
  children,
  trailing,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`group relative flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors duration-150 ${
        active ? "bg-raised text-ink" : "text-dim hover:bg-hover hover:text-ink"
      }`}
    >
      {active && <span className="absolute inset-y-1.5 -left-2 w-0.5 rounded-full bg-accent" />}
      <span className={active ? "text-accent" : "text-faint group-hover:text-dim"}>{icon}</span>
      <span className="truncate">{children}</span>
      {trailing && <span className="ml-auto">{trailing}</span>}
    </button>
  );
}

function InsightRow({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-faint">{label}</span>
      <span className={`font-mono tabular-nums ${danger && value > 0 ? "font-semibold text-danger" : "text-dim"}`}>
        {value}
      </span>
    </div>
  );
}

export function DashboardSidebar({
  projects,
  stats,
  savedViews,
  onApplyView,
  onDeleteView,
  onOpenStats,
  currentUser,
  loginDraft,
  loginError,
  authSubmitting,
  activeFilterTab,
  selectedProjectId,
  gitSyncing,
  backupExporting,
  onLoginDraftChange,
  onLogin,
  onLogout,
  onFilterTabChange,
  onProjectSelect,
  onRunGitSync,
  onExportBackup,
  onOpenShortcuts,
}: DashboardSidebarProps) {
  return (
    <aside className="flex w-full max-h-[42dvh] shrink-0 flex-col justify-between overflow-y-auto border-b border-line bg-surface lg:h-dvh lg:max-h-none lg:w-60 lg:border-b-0 lg:border-r">
      <div className="shrink-0">
        {/* Brand */}
        <div className="flex h-14 items-center gap-2.5 border-b border-line px-4">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-accent font-mono text-[13px] font-bold text-accent-ink">
            V
          </div>
          <span className="text-[15px] font-semibold tracking-tight">Vector</span>
          <span className="ml-auto rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest text-faint">
            local
          </span>
        </div>

        {/* Views */}
        <nav className="px-4 py-4">
          <h3 className="mb-2 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Views
          </h3>
          <ul className="space-y-0.5">
            <li>
              <NavButton
                active={activeFilterTab === "all" && !selectedProjectId}
                onClick={() => {
                  onFilterTabChange("all");
                  onProjectSelect(null);
                }}
                icon={
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                  </svg>
                }
              >
                All Issues
              </NavButton>
            </li>
            <li>
              <NavButton
                active={activeFilterTab === "assigned"}
                onClick={() => {
                  onFilterTabChange("assigned");
                  onProjectSelect(null);
                }}
                icon={
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.1a7.5 7.5 0 0115 0v.15H4.5v-.15z" />
                  </svg>
                }
              >
                {currentUser ? "Assigned to me" : "Assigned"}
              </NavButton>
            </li>
            <li>
              <NavButton
                active={activeFilterTab === "my-active"}
                onClick={() => {
                  onFilterTabChange("my-active");
                  onProjectSelect(null);
                }}
                icon={
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                  </svg>
                }
              >
                {currentUser ? "My Active Tasks" : "Active Tasks"}
              </NavButton>
            </li>
          </ul>
        </nav>

        {/* Saved views */}
        {savedViews.length > 0 && (
          <div className="border-t border-line px-4 py-4">
            <h3 className="mb-2 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
              Saved Views
            </h3>
            <ul className="space-y-0.5">
              {savedViews.map((view) => (
                <li key={view.id} className="group relative">
                  <NavButton
                    active={false}
                    onClick={() => onApplyView(view)}
                    icon={
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
                      </svg>
                    }
                  >
                    {view.name}
                  </NavButton>
                  <button
                    onClick={() => onDeleteView(view.id)}
                    aria-label={`Delete saved view ${view.name}`}
                    title="Delete view"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-ghost opacity-0 transition-opacity hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Projects */}
        <div className="border-t border-line px-4 py-4">
          <h3 className="mb-2 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Projects
          </h3>
          <ul className="space-y-0.5">
            {projects.map((project, index) => (
              <li key={project.id}>
                <NavButton
                  active={selectedProjectId === project.id}
                  onClick={() => {
                    onProjectSelect(project.id);
                    onFilterTabChange("all");
                  }}
                  icon={
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded font-mono text-[9px] font-bold ${
                        PROJECT_TINTS[index % PROJECT_TINTS.length]
                      }`}
                    >
                      {project.id[0]}
                    </span>
                  }
                  trailing={
                    <span className="font-mono text-[10px] tabular-nums text-faint">
                      {project.counts.total}
                    </span>
                  }
                >
                  {project.name}
                </NavButton>
              </li>
            ))}
          </ul>
        </div>

        {/* Insights */}
        {stats && (
          <div className="border-t border-line px-4 py-4">
            <div className="mb-2 flex items-center justify-between px-2.5">
              <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
                Insights
              </h3>
              <button
                onClick={onOpenStats}
                aria-label="Open stats panel"
                title="Open stats panel"
                className="rounded p-0.5 text-ghost transition-colors hover:text-accent"
              >
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                </svg>
              </button>
            </div>
            <div className="space-y-1.5 px-2.5">
              <InsightRow
                label="Open issues"
                value={stats.byStatus.BACKLOG + stats.byStatus.TODO + stats.byStatus.IN_PROGRESS}
              />
              <InsightRow label="Overdue" value={stats.overdue} danger />
              <InsightRow label="Events · 7d" value={stats.activityLast7Days} />
            </div>
          </div>
        )}
      </div>

      {/* Session + actions */}
      <div className="flex shrink-0 flex-col gap-2 border-t border-line bg-canvas/40 p-4">
        {currentUser ? (
          <div className="rounded-lg border border-line bg-raised p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/15 font-mono text-[11px] font-bold text-accent">
                {currentUser.name[0]}
              </div>
              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium text-ink">{currentUser.name}</div>
                <div className="truncate font-mono text-[10px] text-faint">{currentUser.email}</div>
              </div>
            </div>
            <button
              onClick={onLogout}
              disabled={authSubmitting}
              className="mt-2.5 w-full rounded-md border border-line px-3 py-1.5 text-xs font-medium text-dim transition-colors hover:border-line-strong hover:text-ink disabled:opacity-50"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <form
            className="space-y-2 rounded-lg border border-line bg-raised p-3"
            onSubmit={(event) => {
              event.preventDefault();
              onLogin();
            }}
          >
            <div className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
              Sign In
            </div>
            <input
              type="email"
              value={loginDraft.email}
              onChange={(event) => onLoginDraftChange({ ...loginDraft, email: event.target.value })}
              placeholder="alice@vector.local"
              autoComplete="email"
              className="w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-ghost focus:border-accent/50 focus:outline-none"
            />
            <input
              type="password"
              value={loginDraft.password}
              onChange={(event) => onLoginDraftChange({ ...loginDraft, password: event.target.value })}
              placeholder="Password"
              autoComplete="current-password"
              className="w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-ghost focus:border-accent/50 focus:outline-none"
            />
            {loginError && <p className="text-[11px] leading-snug text-danger">{loginError}</p>}
            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {authSubmitting ? "Signing In..." : "Sign In"}
            </button>
          </form>
        )}

        <button
          onClick={onRunGitSync}
          disabled={gitSyncing || !currentUser}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-line bg-raised px-3 py-2 text-xs font-medium text-dim transition-colors hover:border-line-strong hover:text-ink disabled:opacity-50"
        >
          {gitSyncing ? (
            <span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-line-strong border-t-accent" />
          ) : (
            <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
              <path d="M9.5 3.25a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25zm-6 0a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0zm8.25-.75a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zM4.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5z" />
            </svg>
          )}
          Sync Local Git
        </button>

        <button
          onClick={onExportBackup}
          disabled={backupExporting || !currentUser}
          className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-hover hover:text-dim disabled:opacity-50"
        >
          {backupExporting ? (
            <span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-line-strong border-t-dim" />
          ) : (
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l4-4m-4 4l-4-4M5 21h14" />
            </svg>
          )}
          Export Backup
        </button>

        <button
          onClick={onOpenShortcuts}
          className="flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-1 text-[11px] text-faint transition-colors hover:text-dim"
        >
          <span className="kbd">?</span>
          Keyboard Shortcuts
        </button>
      </div>
    </aside>
  );
}
