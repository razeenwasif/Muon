import type { FormEvent } from "react";
import type { GitSyncLog, IssueDraftSetter, NewIssueDraft } from "@/app/_components/dashboard-types";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/app/_components/issue-options";
import type { Priority, Project, Status, User } from "@/lib/vector-domain";

type CreateIssueModalProps = {
  draft: NewIssueDraft;
  projects: Project[];
  users: User[];
  onDraftChange: IssueDraftSetter;
  onSubmit: (event: FormEvent) => void;
  onClose: () => void;
};

type KeyboardShortcutsModalProps = {
  onClose: () => void;
};

type GitSyncPanelProps = {
  log: GitSyncLog;
  onClose: () => void;
};

export function CreateIssueModal({
  draft,
  projects,
  users,
  onDraftChange,
  onSubmit,
  onClose,
}: CreateIssueModalProps) {
  return (
    <div className="fixed inset-0 bg-black/60 custom-blur flex items-center justify-center z-45 p-4 animate-fade-in">
      <div className="bg-[#0d111e] border border-white/10 rounded-lg max-w-lg w-full max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-2xl shadow-black/80">
        <div className="h-14 px-6 border-b border-white/5 flex items-center justify-between bg-[#090c15]/30">
          <span className="font-semibold text-sm">New Issue</span>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/5 text-gray-500 hover:text-gray-300 rounded transition-all cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1.5">
              Title *
            </label>
            <input
              type="text"
              required
              value={draft.title}
              onChange={(e) => onDraftChange(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Task title or user story summary..."
              className="w-full bg-[#090c15] border border-white/5 hover:border-white/10 focus:border-indigo-400 focus:outline-none rounded px-3 py-2 text-sm placeholder-gray-600"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1.5">
              Description
            </label>
            <textarea
              value={draft.description}
              onChange={(e) => onDraftChange(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe details, acceptance criteria, or branch requirements..."
              className="w-full bg-[#090c15] border border-white/5 hover:border-white/10 focus:border-indigo-400 focus:outline-none rounded px-3 py-2 text-sm placeholder-gray-600 min-h-[90px] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1.5">
                Project *
              </label>
              <select
                value={draft.projectId}
                onChange={(e) => onDraftChange(prev => ({ ...prev, projectId: e.target.value }))}
                className="w-full bg-[#090c15] border border-white/5 hover:border-white/10 rounded px-3 py-2 text-xs text-gray-300 focus:outline-none cursor-pointer"
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1.5">
                Assignee
              </label>
              <select
                value={draft.assigneeId}
                onChange={(e) => onDraftChange(prev => ({ ...prev, assigneeId: e.target.value }))}
                className="w-full bg-[#090c15] border border-white/5 hover:border-white/10 rounded px-3 py-2 text-xs text-gray-300 focus:outline-none cursor-pointer"
              >
                <option value="">Unassigned</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1.5">
                Priority
              </label>
              <select
                value={draft.priority}
                onChange={(e) => onDraftChange(prev => ({ ...prev, priority: e.target.value as Priority }))}
                className="w-full bg-[#090c15] border border-white/5 hover:border-white/10 rounded px-3 py-2 text-xs text-gray-300 focus:outline-none cursor-pointer"
              >
                {PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1.5">
                Status
              </label>
              <select
                value={draft.status}
                onChange={(e) => onDraftChange(prev => ({ ...prev, status: e.target.value as Status }))}
                className="w-full bg-[#090c15] border border-white/5 hover:border-white/10 rounded px-3 py-2 text-xs text-gray-300 focus:outline-none cursor-pointer"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-500 font-bold uppercase tracking-wider mb-1.5">
              Due Date
            </label>
            <input
              type="date"
              value={draft.dueDate}
              onChange={(e) => onDraftChange(prev => ({ ...prev, dueDate: e.target.value }))}
              className="w-full bg-[#090c15] border border-white/5 hover:border-white/10 focus:border-indigo-400 focus:outline-none rounded px-3 py-2 text-xs text-gray-300 [color-scheme:dark]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs hover:bg-white/5 border border-white/5 hover:border-white/10 text-gray-400 hover:text-gray-200 rounded font-semibold transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs bg-indigo-500 hover:bg-indigo-600 text-white rounded font-semibold transition-all shadow-md shadow-indigo-500/10 cursor-pointer"
            >
              Create Issue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function KeyboardShortcutsModal({ onClose }: KeyboardShortcutsModalProps) {
  return (
    <div className="fixed inset-0 bg-black/60 custom-blur flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className="bg-[#0d111e] border border-white/10 rounded-lg max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-2xl shadow-black/80">
        <div className="h-14 px-6 border-b border-white/5 flex items-center justify-between bg-[#090c15]/30">
          <span className="font-semibold text-sm">Keyboard Shortcuts</span>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/5 text-gray-500 hover:text-gray-300 rounded transition-all cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="space-y-2">
            <h4 className="text-gray-400 font-bold uppercase tracking-wider text-[10px]">Navigation</h4>
            <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Move down issue list</span><kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">j</kbd> or <kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">↓</kbd></div>
            <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Move up issue list</span><kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">k</kbd> or <kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">↑</kbd></div>
            <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Open active issue details</span><kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">Enter</kbd> or <kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">o</kbd></div>
            <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Close details drawer / modal</span><kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">Esc</kbd> or <kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">Backspace</kbd></div>
            <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Focus search bar</span><kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">/</kbd></div>
          </div>

          <div className="space-y-2">
            <h4 className="text-gray-400 font-bold uppercase tracking-wider text-[10px] mt-4">Issue Actions</h4>
            <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Create new issue</span><kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">c</kbd> or <kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">n</kbd></div>
            <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Change status</span><kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">s</kbd> then status shortcut key <span className="text-gray-500">(b: backlog, t: todo, i: progress, d: done, c: cancel)</span></div>
            <div className="flex justify-between py-1 border-b border-white/5"><span className="text-gray-400">Change priority</span><kbd className="px-1.5 py-0.2 rounded bg-white/10 font-mono text-[10px]">p</kbd> then priority shortcut key <span className="text-gray-500">(u: urgent, h: high, m: medium, l: low, n: none)</span></div>
          </div>

          <div className="pt-2 text-[10px] text-gray-500 text-center">
            * Note: hotkeys are disabled while focused on input fields/textareas.
          </div>
        </div>
      </div>
    </div>
  );
}

export function GitSyncPanel({ log, onClose }: GitSyncPanelProps) {
  return (
    <div className="fixed inset-0 bg-black/60 custom-blur flex items-center justify-center z-45 p-4 animate-fade-in">
      <div className="bg-[#0d111e] border border-white/10 rounded-lg max-w-2xl w-full max-h-[calc(100dvh-2rem)] overflow-hidden shadow-2xl shadow-black/80">
        <div className="h-14 px-6 border-b border-white/5 flex items-center justify-between bg-[#090c15]/30">
          <span className="font-semibold text-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Git Sync Dashboard
          </span>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/5 text-gray-500 hover:text-gray-300 rounded transition-all cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[500px] overflow-y-auto">
          <div className="bg-white/5 p-4 rounded border border-white/5 text-sm space-y-2">
            <h4 className="text-gray-300 font-bold text-xs uppercase tracking-wider">Sync Summary</h4>
            <p className="text-xs text-gray-400">
              Inspected local git repository branches and commits. Found <strong className="text-white">{log.branches.length}</strong> branches and scanned <strong className="text-white">{log.recentCommits.length}</strong> commit logs.
            </p>
            {log.updatesSynced.length === 0 ? (
              <p className="text-xs text-indigo-300 italic">Everything is in sync. No new status changes detected.</p>
            ) : (
              <div className="space-y-1.5 mt-2">
                <p className="text-xs text-emerald-400 font-bold">Auto-transitioned Issues:</p>
                {log.updatesSynced.map((update, index) => (
                  <div key={index} className="text-xs font-mono bg-black/30 p-2 rounded border border-white/5 flex justify-between">
                    <span>{update.issueId}: <span className="text-rose-300">{update.prevStatus}</span>{" -> "}<span className="text-emerald-300">{update.newStatus}</span></span>
                    <span className="text-gray-500">Reason: {update.reason}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h4 className="text-gray-400 font-bold text-[10px] uppercase tracking-wider">Scanned Local Branches</h4>
            <div className="flex flex-wrap gap-2">
              {log.branches.map((branch, index) => (
                <span key={index} className="px-2.5 py-1 bg-black/40 border border-white/5 rounded font-mono text-[10px] text-gray-300">
                  {branch}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-gray-400 font-bold text-[10px] uppercase tracking-wider">Recent Local Commit Logs</h4>
            <div className="space-y-1 border border-white/5 bg-black/30 p-3 rounded font-mono text-[10px] text-gray-400 max-h-[150px] overflow-y-auto">
              {log.recentCommits.map((commit, index) => (
                <div key={index} className="truncate">
                  {commit}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/5 flex justify-end bg-[#090c15]/30">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded font-medium text-xs transition-all shadow-md cursor-pointer"
          >
            Close Log Feed
          </button>
        </div>
      </div>
    </div>
  );
}
