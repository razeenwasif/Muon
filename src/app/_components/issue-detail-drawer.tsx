import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/app/_components/issue-options";
import type { Issue, IssueUpdateField, Priority, Status, User } from "@/lib/vector-domain";

type IssueDetailDrawerProps = {
  issue: Issue;
  users: User[];
  onClose: () => void;
  onDelete: (issueId: string) => void;
  onUpdateField: (id: string, field: IssueUpdateField, value: string | null) => void;
};

export function IssueDetailDrawer({
  issue,
  users,
  onClose,
  onDelete,
  onUpdateField,
}: IssueDetailDrawerProps) {
  return (
    <aside className="fixed inset-0 z-40 bg-[#0d111e]/95 border-l border-white/5 custom-blur flex flex-col justify-between animate-fade-in lg:relative lg:inset-auto lg:z-20 lg:w-[450px] lg:shrink-0">
      <div className="flex-1 overflow-y-auto flex flex-col">
        <div className="h-16 px-6 border-b border-white/5 flex items-center justify-between shrink-0 bg-[#090c15]/30">
          <span className="font-mono text-sm font-bold text-indigo-400">
            {issue.id}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onDelete(issue.id)}
              title="Delete Issue"
              className="p-2 hover:bg-rose-500/10 text-gray-500 hover:text-rose-400 rounded-md transition-all cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/5 text-gray-500 hover:text-gray-300 rounded-md transition-all cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6 border-b border-white/5">
          <input
            key={`${issue.id}-title`}
            type="text"
            defaultValue={issue.title}
            onBlur={(e) => {
              const nextTitle = e.currentTarget.value.trim();
              if (!nextTitle) {
                e.currentTarget.value = issue.title;
                return;
              }
              if (nextTitle !== issue.title) {
                onUpdateField(issue.id, "title", nextTitle);
              }
            }}
            className="w-full bg-transparent font-bold text-lg border-0 focus:ring-0 focus:outline-none p-0 text-white placeholder-gray-600 border-b border-transparent focus:border-white/10 pb-1"
            placeholder="Issue Title"
          />
          <textarea
            key={`${issue.id}-description`}
            defaultValue={issue.description || ""}
            onBlur={(e) => {
              const nextDescription = e.currentTarget.value || null;
              if (nextDescription !== issue.description) {
                onUpdateField(issue.id, "description", nextDescription);
              }
            }}
            className="w-full bg-transparent text-sm border-0 focus:ring-0 focus:outline-none p-0 text-gray-300 placeholder-gray-600 resize-none min-h-[100px] mt-4 focus:border-white/10"
            placeholder="Add a detailed description..."
          />
        </div>

        <div className="p-6 border-b border-white/5 space-y-4">
          <h3 className="text-gray-500 text-[10px] font-bold uppercase tracking-wider">
            Properties
          </h3>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Status</span>
            <select
              value={issue.status}
              onChange={(e) => onUpdateField(issue.id, "status", e.target.value as Status)}
              className="bg-[#090c15] border border-white/5 hover:border-white/10 rounded px-2 py-1 text-xs text-gray-300 focus:outline-none cursor-pointer"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Priority</span>
            <select
              value={issue.priority}
              onChange={(e) => onUpdateField(issue.id, "priority", e.target.value as Priority)}
              className="bg-[#090c15] border border-white/5 hover:border-white/10 rounded px-2 py-1 text-xs text-gray-300 focus:outline-none cursor-pointer"
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Assignee</span>
            <select
              value={issue.assigneeId || ""}
              onChange={(e) => onUpdateField(issue.id, "assigneeId", e.target.value || null)}
              className="bg-[#090c15] border border-white/5 hover:border-white/10 rounded px-2 py-1 text-xs text-gray-300 focus:outline-none cursor-pointer"
            >
              <option value="">Unassigned</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Due Date</span>
            <input
              type="date"
              value={issue.dueDate?.slice(0, 10) ?? ""}
              onChange={(e) => onUpdateField(issue.id, "dueDate", e.target.value || null)}
              className="bg-[#090c15] border border-white/5 hover:border-white/10 rounded px-2 py-1 text-xs text-gray-300 focus:outline-none cursor-pointer [color-scheme:dark]"
            />
          </div>

          <div className="flex items-center justify-between text-sm border-t border-white/5 pt-3">
            <span className="text-gray-400 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7a3 3 0 100-6 3 3 0 000 6zM8 7a3 3 0 120 6m0-6a3 3 0 110 6m-3 1a3 3 0 100-6 3 3 0 000 6zm3-5h4M17 13a3 3 0 100-6 3 3 0 000 6z" />
              </svg>
              Git Branch
            </span>
            <input
              key={`${issue.id}-gitBranch`}
              type="text"
              defaultValue={issue.gitBranch || ""}
              onBlur={(e) => {
                const nextBranch = e.currentTarget.value.trim() || null;
                if (nextBranch !== issue.gitBranch) {
                  onUpdateField(issue.id, "gitBranch", nextBranch);
                }
              }}
              placeholder="No branch linked"
              className="bg-[#090c15] border border-white/5 hover:border-white/10 rounded px-2.5 py-0.8 text-xs text-gray-300 focus:outline-none placeholder-gray-600 max-w-[200px] text-right font-mono"
            />
          </div>
        </div>

        <div className="p-6 flex-1 flex flex-col">
          <h3 className="text-gray-500 text-[10px] font-bold uppercase tracking-wider mb-4">
            Activity Feed
          </h3>
          <div className="flex-1 overflow-y-auto space-y-3.5 min-h-[150px] pr-2">
            {issue.activities.length > 0 ? (
              issue.activities.map((activity) => (
                <div key={activity.id} className="text-xs flex gap-2.5 items-start">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/50 mt-1.5 shrink-0" />
                  <div className="flex-1">
                    <p className="text-gray-300 leading-normal">{activity.action}</p>
                    <span className="text-[10px] text-gray-600 block mt-0.5">
                      {new Date(activity.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-600 italic">No activity registered.</p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
