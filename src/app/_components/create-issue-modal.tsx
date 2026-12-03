"use client";

import { useState } from "react";
import { CloseIcon } from "@/app/_components/icons";
import { AssigneeMenu, DueDatePicker, PriorityMenu, ProjectMenu, StatusMenu } from "@/app/_components/issue-properties";
import { IconButton, Modal, ProjectTile, buttonClass } from "@/app/_components/ui";
import { useWorkspace } from "@/app/_components/workspace-provider";

export function CreateIssueModal({ onClose }: { onClose: () => void }) {
  const { actions, workspace, issueList } = useWorkspace();
  const { newIssue: draft, setNewIssue: setDraft } = actions;
  const [createMore, setCreateMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Start in the project the list is showing, if any.
  const [initialised, setInitialised] = useState(false);
  if (!initialised) {
    setInitialised(true);
    if (issueList.selectedProjectId && issueList.selectedProjectId !== draft.projectId) {
      setDraft((prev) => ({ ...prev, projectId: issueList.selectedProjectId as string }));
    }
  }

  const submit = async () => {
    if (!draft.title.trim() || submitting) return;
    setSubmitting(true);
    try {
      const created = await actions.createIssue();
      if (created && !createMore) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal label="New issue" onClose={onClose} width={760} top={110} allowOverflow>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            void submit();
          }
        }}
        className="flex flex-col"
      >
        <div className="flex items-center gap-2 px-3.5 pl-[18px] pt-3.5">
          <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-line-strong bg-overlay px-2 text-xs font-medium text-soft">
            <ProjectTile projectId={draft.projectId} size={14} />
            {draft.projectId}
          </span>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#6b6f76" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M6 4l4 4-4 4" /></svg>
          <span className="text-[13px] text-soft">New issue</span>
          <span className="flex-1" />
          <IconButton label="Close" onClick={onClose}><CloseIcon size={14} /></IconButton>
        </div>

        <input
          autoFocus
          required
          value={draft.title}
          onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
          placeholder="Issue title"
          aria-label="Issue title"
          className="mx-[18px] mt-3.5 bg-transparent text-lg font-semibold tracking-[-0.01em] text-ink placeholder:text-ghost focus:outline-none"
        />
        <textarea
          value={draft.description}
          onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))}
          placeholder="Add description…"
          aria-label="Description"
          className="mx-[18px] mt-2.5 min-h-[110px] resize-none bg-transparent text-sm leading-relaxed text-soft placeholder:text-ghost focus:outline-none"
        />

        <div className="flex flex-wrap gap-1.5 px-[18px] pb-4 pt-2.5">
          <StatusMenu variant="chip" value={draft.status} onChange={(status) => setDraft((prev) => ({ ...prev, status }))} />
          <PriorityMenu variant="chip" value={draft.priority} onChange={(priority) => setDraft((prev) => ({ ...prev, priority }))} />
          <AssigneeMenu
            variant="chip"
            value={draft.assigneeId || null}
            users={workspace.users}
            onChange={(assigneeId) => setDraft((prev) => ({ ...prev, assigneeId: assigneeId ?? "" }))}
          />
          <ProjectMenu variant="chip" value={draft.projectId} projects={workspace.projects} onChange={(projectId) => setDraft((prev) => ({ ...prev, projectId }))} />
          <DueDatePicker variant="chip" value={draft.dueDate || null} onChange={(dueDate) => setDraft((prev) => ({ ...prev, dueDate: dueDate ?? "" }))} />
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line px-3.5 py-3 pl-[18px]">
          <span className="flex-1 text-xs text-faint">Send it to Baryon from the issue once it exists (B).</span>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={createMore} onChange={(event) => setCreateMore(event.target.checked)} className="h-3.5 w-3.5 accent-accent" />
            Create more
          </label>
          <button type="submit" disabled={!draft.title.trim() || submitting} className={buttonClass("accent", "md")}>
            {submitting ? "Creating…" : "Create issue"}
            <span className="text-[11px] text-[#e4e6fb]">⌘↵</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
