import { useState } from "react";
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from "@/app/_components/issue-options";
import {
  MAX_COMMENT_LENGTH,
  canModifyComment,
  type Issue,
  type IssueComment,
  type IssueUpdateField,
  type Priority,
  type Status,
  type User,
} from "@/lib/vector-domain";

type IssueDetailDrawerProps = {
  issue: Issue;
  users: User[];
  currentUser: User | null;
  onClose: () => void;
  onDelete: (issueId: string) => void;
  onUpdateField: (id: string, field: IssueUpdateField, value: string | null) => void;
  onAddComment: (id: string, body: string) => Promise<void>;
  onEditComment: (issueId: string, commentId: string, body: string) => Promise<void>;
  onDeleteComment: (issueId: string, commentId: string) => void;
};

const PROPERTY_CONTROL_CLASS =
  "cursor-pointer rounded-md border border-line bg-raised px-2 py-1 text-xs text-dim transition-colors hover:border-line-strong hover:text-ink focus:outline-none";

function PropertyRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="shrink-0 text-xs text-faint">{label}</span>
      {children}
    </div>
  );
}

function CommentCard({
  comment,
  canModify,
  onEdit,
  onDelete,
}: {
  comment: IssueComment;
  canModify: boolean;
  onEdit: (body: string) => Promise<void>;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);
  const [saving, setSaving] = useState(false);

  const saveEdit = async () => {
    const body = draft.trim();
    if (!body || saving) return;
    setSaving(true);
    try {
      await onEdit(body);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="group rounded-lg border border-line bg-raised p-3">
      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent/15 font-mono text-[9px] font-bold text-accent">
          {comment.author?.name?.[0] ?? "·"}
        </span>
        <span className="text-xs font-medium text-ink">
          {comment.author?.name ?? "Former user"}
        </span>
        {comment.editedAt && (
          <span className="font-mono text-[9px] uppercase tracking-wider text-ghost">edited</span>
        )}
        <span className="ml-auto font-mono text-[10px] text-ghost">
          {new Date(comment.createdAt).toLocaleString()}
        </span>
        {canModify && !editing && (
          <span className="flex items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
            <button
              onClick={() => {
                setDraft(comment.body);
                setEditing(true);
              }}
              aria-label="Edit comment"
              title="Edit comment"
              className="rounded p-1 text-ghost transition-colors hover:text-ink"
            >
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.862 4.487z" />
              </svg>
            </button>
            <button
              onClick={onDelete}
              aria-label="Delete comment"
              title="Delete comment"
              className="rounded p-1 text-ghost transition-colors hover:text-danger"
            >
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </span>
        )}
      </div>
      {editing ? (
        <div className="mt-2 space-y-2">
          <textarea
            value={draft}
            maxLength={MAX_COMMENT_LENGTH}
            autoFocus
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                void saveEdit();
              }
              if (e.key === "Escape") {
                e.stopPropagation();
                setEditing(false);
              }
            }}
            className="min-h-[56px] w-full resize-none rounded-md border border-line bg-surface px-2.5 py-2 text-xs leading-relaxed text-ink focus:border-accent/50 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setEditing(false)}
              className="rounded-md border border-line px-2.5 py-1 text-[11px] font-medium text-dim transition-colors hover:border-line-strong hover:text-ink"
            >
              Cancel
            </button>
            <button
              onClick={() => void saveEdit()}
              disabled={!draft.trim() || saving}
              className="rounded-md bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-dim">
          {comment.body}
        </p>
      )}
    </div>
  );
}

function CommentComposer({
  issueId,
  onAddComment,
}: {
  issueId: string;
  onAddComment: (id: string, body: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    const body = draft.trim();
    if (!body || submitting) return;
    setSubmitting(true);
    try {
      await onAddComment(issueId, body);
      setDraft("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-3 space-y-2">
      <textarea
        value={draft}
        maxLength={MAX_COMMENT_LENGTH}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void submit();
          }
        }}
        placeholder="Leave a comment…"
        className="min-h-[64px] w-full resize-none rounded-md border border-line bg-raised px-2.5 py-2 text-xs leading-relaxed text-ink placeholder:text-ghost transition-colors hover:border-line-strong focus:border-accent/50 focus:outline-none"
      />
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] text-ghost">
          <span className="kbd">⌘</span> <span className="kbd">↵</span> to send
        </span>
        <button
          onClick={() => void submit()}
          disabled={!draft.trim() || submitting}
          className="rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {submitting ? "Posting…" : "Comment"}
        </button>
      </div>
    </div>
  );
}

export function IssueDetailDrawer({
  issue,
  users,
  currentUser,
  onClose,
  onDelete,
  onUpdateField,
  onAddComment,
  onEditComment,
  onDeleteComment,
}: IssueDetailDrawerProps) {
  return (
    <aside className="animate-drawer-in fixed inset-0 z-40 flex flex-col border-l border-line bg-surface/95 backdrop-blur-md lg:relative lg:inset-auto lg:z-20 lg:w-[440px] lg:shrink-0 lg:bg-surface">
      <div className="flex flex-1 flex-col overflow-y-auto">
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-5">
          <span className="font-mono text-[13px] font-semibold text-accent">{issue.id}</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onDelete(issue.id)}
              title="Delete Issue"
              aria-label="Delete issue"
              className="rounded-md p-2 text-faint transition-colors hover:bg-danger/10 hover:text-danger"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
            <button
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-md p-2 text-faint transition-colors hover:bg-hover hover:text-ink"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Title + description */}
        <div className="border-b border-line p-5">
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
            className="w-full border-0 bg-transparent pb-1 text-base font-semibold text-ink placeholder:text-ghost focus:outline-none"
            placeholder="Issue title"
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
            className="mt-3 min-h-[100px] w-full resize-none border-0 bg-transparent text-[13px] leading-relaxed text-dim placeholder:text-ghost focus:outline-none"
            placeholder="Add a detailed description…"
          />
        </div>

        {/* Properties */}
        <div className="space-y-3.5 border-b border-line p-5">
          <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Properties
          </h3>

          <PropertyRow label="Status">
            <select
              value={issue.status}
              onChange={(e) => onUpdateField(issue.id, "status", e.target.value as Status)}
              className={PROPERTY_CONTROL_CLASS}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </PropertyRow>

          <PropertyRow label="Priority">
            <select
              value={issue.priority}
              onChange={(e) => onUpdateField(issue.id, "priority", e.target.value as Priority)}
              className={PROPERTY_CONTROL_CLASS}
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </PropertyRow>

          <PropertyRow label="Assignee">
            <select
              value={issue.assigneeId || ""}
              onChange={(e) => onUpdateField(issue.id, "assigneeId", e.target.value || null)}
              className={PROPERTY_CONTROL_CLASS}
            >
              <option value="">Unassigned</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>{user.name}</option>
              ))}
            </select>
          </PropertyRow>

          <PropertyRow label="Due Date">
            <input
              type="date"
              value={issue.dueDate?.slice(0, 10) ?? ""}
              onChange={(e) => onUpdateField(issue.id, "dueDate", e.target.value || null)}
              className={`${PROPERTY_CONTROL_CLASS} font-mono [color-scheme:dark]`}
            />
          </PropertyRow>

          <div className="border-t border-line pt-3.5">
            <PropertyRow label="Git Branch">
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
                className="max-w-[210px] rounded-md border border-line bg-raised px-2 py-1 text-right font-mono text-[11px] text-dim placeholder:text-ghost transition-colors hover:border-line-strong focus:border-accent/50 focus:outline-none"
              />
            </PropertyRow>
          </div>
        </div>

        {/* Comments */}
        <div className="border-b border-line p-5">
          <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Comments{issue.comments.length > 0 && <span className="ml-1.5 text-ghost">{issue.comments.length}</span>}
          </h3>
          {issue.comments.length > 0 && (
            <div className="mt-3 space-y-3">
              {issue.comments.map((comment) => (
                <CommentCard
                  key={comment.id}
                  comment={comment}
                  canModify={canModifyComment(comment.authorId, currentUser?.id ?? null)}
                  onEdit={(body) => onEditComment(issue.id, comment.id, body)}
                  onDelete={() => onDeleteComment(issue.id, comment.id)}
                />
              ))}
            </div>
          )}
          <CommentComposer issueId={issue.id} onAddComment={onAddComment} />
        </div>

        {/* Activity timeline */}
        <div className="flex flex-1 flex-col p-5">
          <h3 className="mb-4 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Activity
          </h3>
          {issue.activities.length > 0 ? (
            <div className="relative min-h-[120px] flex-1 space-y-4 overflow-y-auto pr-2">
              <span className="absolute bottom-1 left-[3px] top-1 w-px bg-line" aria-hidden />
              {issue.activities.map((activity) => (
                <div key={activity.id} className="relative flex items-start gap-3 pl-0 text-xs">
                  <span className="relative z-10 mt-1 h-[7px] w-[7px] shrink-0 rounded-full border border-line-strong bg-surface" />
                  <div className="flex-1">
                    <p className="leading-normal text-dim">{activity.action}</p>
                    <span className="mt-0.5 block font-mono text-[10px] text-ghost">
                      {new Date(activity.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs italic text-ghost">No activity yet.</p>
          )}
        </div>
      </div>
    </aside>
  );
}
