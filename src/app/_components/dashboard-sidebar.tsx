import type { FilterTab, LoginDraft } from "@/app/_components/dashboard-types";
import type { Project, User } from "@/lib/vector-domain";

type DashboardSidebarProps = {
  projects: Project[];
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

export function DashboardSidebar({
  projects,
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
    <aside className="w-full max-h-[42dvh] overflow-y-auto bg-[#070910] border-b border-white/5 flex flex-col justify-between shrink-0 lg:h-dvh lg:max-h-none lg:w-64 lg:border-b-0 lg:border-r">
      <div className="min-h-0">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-white/5 bg-[#090c15]/30">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-400 flex items-center justify-center font-bold text-black text-sm tracking-wider shadow-indigo-500/20 shadow-md">
            V
          </div>
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-gray-100 to-gray-300 bg-clip-text text-transparent">
            Vector
          </span>
          <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/5 text-gray-400 font-semibold border border-white/10 ml-auto">
            Server
          </span>
        </div>

        <div className="p-4">
          <h3 className="text-gray-500 text-[10px] font-bold uppercase tracking-wider px-2 mb-2">
            Views
          </h3>
          <ul className="space-y-1">
            <li>
              <button
                onClick={() => {
                  onFilterTabChange("all");
                  onProjectSelect(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-200 ${
                  activeFilterTab === "all" && !selectedProjectId
                    ? "bg-indigo-500/10 text-indigo-300 font-medium"
                    : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                All Issues
              </button>
            </li>
            <li>
              <button
                onClick={() => {
                  onFilterTabChange("assigned");
                  onProjectSelect(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-200 ${
                  activeFilterTab === "assigned"
                    ? "bg-indigo-500/10 text-indigo-300 font-medium"
                    : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                {currentUser ? "Assigned to me" : "Assigned"}
              </button>
            </li>
            <li>
              <button
                onClick={() => {
                  onFilterTabChange("my-active");
                  onProjectSelect(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-200 ${
                  activeFilterTab === "my-active"
                    ? "bg-indigo-500/10 text-indigo-300 font-medium"
                    : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                }`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                {currentUser ? "My Active Tasks" : "Active Tasks"}
              </button>
            </li>
          </ul>
        </div>

        <div className="p-4 border-t border-white/5">
          <h3 className="text-gray-500 text-[10px] font-bold uppercase tracking-wider px-2 mb-2">
            Projects
          </h3>
          <ul className="space-y-1">
            {projects.map((project) => (
              <li key={project.id}>
                <button
                  onClick={() => {
                    onProjectSelect(project.id);
                    onFilterTabChange("all");
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-all duration-200 ${
                    selectedProjectId === project.id
                      ? "bg-indigo-500/10 text-indigo-300 font-medium"
                      : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded bg-indigo-400/20 text-indigo-300 font-mono text-[9px] flex items-center justify-center font-bold">
                      {project.id[0]}
                    </span>
                    {project.name}
                  </span>
                  <span className="text-[10px] bg-white/5 px-1.5 py-0.5 rounded text-gray-500 border border-white/5 font-mono">
                    {project.counts.total}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="p-4 border-t border-white/5 bg-[#06080e]/50 flex flex-col gap-2">
        {currentUser ? (
          <div className="rounded border border-white/10 bg-[#0d111e] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Signed In
            </div>
            <div className="mt-1 text-sm font-semibold text-gray-200">{currentUser.name}</div>
            <div className="text-[11px] text-gray-500">{currentUser.email}</div>
            <button
              onClick={onLogout}
              disabled={authSubmitting}
              className="mt-3 w-full rounded border border-white/10 px-3 py-1.5 text-xs font-semibold text-gray-400 hover:bg-white/5 hover:text-gray-200 disabled:opacity-55"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <form
            className="rounded border border-white/10 bg-[#0d111e] p-3 space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              onLogin();
            }}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Sign In
            </div>
            <input
              type="email"
              value={loginDraft.email}
              onChange={(event) => onLoginDraftChange({ ...loginDraft, email: event.target.value })}
              placeholder="alice@vector.local"
              autoComplete="email"
              className="w-full rounded border border-white/10 bg-[#090c15] px-2.5 py-2 text-xs text-gray-300 placeholder:text-gray-600 focus:outline-none focus:border-indigo-400"
            />
            <input
              type="password"
              value={loginDraft.password}
              onChange={(event) => onLoginDraftChange({ ...loginDraft, password: event.target.value })}
              placeholder="Password"
              autoComplete="current-password"
              className="w-full rounded border border-white/10 bg-[#090c15] px-2.5 py-2 text-xs text-gray-300 placeholder:text-gray-600 focus:outline-none focus:border-indigo-400"
            />
            {loginError && (
              <p className="text-[11px] text-rose-300">{loginError}</p>
            )}
            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full rounded bg-indigo-600/80 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-55"
            >
              {authSubmitting ? "Signing In..." : "Sign In"}
            </button>
          </form>
        )}

        <button
          onClick={onRunGitSync}
          disabled={gitSyncing || !currentUser}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded bg-indigo-600/80 hover:bg-indigo-600 text-white font-medium text-xs border border-indigo-400/20 transition-all duration-200 shadow-lg shadow-indigo-600/10 disabled:opacity-55"
        >
          {gitSyncing ? (
            <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          )}
          Sync Local Git
        </button>

        <button
          onClick={onExportBackup}
          disabled={backupExporting || !currentUser}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded border border-white/10 bg-white/5 hover:bg-white/10 text-gray-300 font-medium text-xs transition-all disabled:opacity-55"
        >
          {backupExporting ? (
            <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white/70 rounded-full animate-spin" />
          ) : (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 3v12m0 0l4-4m-4 4l-4-4M5 21h14" />
            </svg>
          )}
          Export Backup
        </button>

        <button
          onClick={onOpenShortcuts}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded hover:bg-white/5 text-gray-500 hover:text-gray-400 text-[11px] font-medium border border-dashed border-white/5 transition-all"
        >
          <span className="px-1.5 py-0.2 rounded bg-white/10 text-gray-300 font-mono text-[9px]">?</span>
          Keyboard Shortcuts
        </button>
      </div>
    </aside>
  );
}
