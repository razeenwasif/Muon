"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BaryonGlyph,
  BranchIcon,
  ExternalIcon,
  LinkIcon,
  MoreIcon,
  PencilIcon,
  PullRequestIcon,
  StopIcon,
  TrashIcon,
} from "@/app/_components/icons";
import { AssigneeMenu, DueDatePicker, PriorityMenu, StatusMenu } from "@/app/_components/issue-properties";
import { PRIORITY_OPTIONS, STATUS_OPTIONS, formatRelative, formatShortDate } from "@/app/_components/issue-options";
import { SessionPanel, SessionStatusPill, modelLabel } from "@/app/_components/session-panel";
import { Avatar, Button, Crumbs, EmptyState, IconButton, Menu, PageHeader, ProjectTile, SectionLabel, TabLink, buttonClass, cx } from "@/app/_components/ui";
import { useWorkspace } from "@/app/_components/workspace-provider";
import { baryonActions, linkForIssue, pullForIssue, sessionForIssue, useBaryon } from "@/app/_data/baryon-store";
import { useIssue } from "@/app/_hooks/use-issue";
import { useKeymap, type Keymap } from "@/app/_hooks/use-hotkeys";
import { MAX_COMMENT_LENGTH, canModifyComment, type Issue, type IssueComment, type IssueUpdateField } from "@/lib/vector-domain";

type Tab = "session" | "details" | "activity" | "code";

export function IssuePageView({ id, tab: requestedTab }: { id: string; tab?: string }) {
  const router = useRouter();
  const ws = useWorkspace();
  const { actions, auth, workspace } = ws;
  const { issue, error, loading, reload } = useIssue(id);
  const baryon = useBaryon();
  const session = sessionForIssue(baryon, id);
  const link = linkForIssue(baryon, id);

  const tab: Tab =
    requestedTab === "session" || requestedTab === "details" || requestedTab === "activity" || requestedTab === "code"
      ? requestedTab
      : session ? "session" : "details";

  const update = async (field: IssueUpdateField, value: string | null) => {
    await actions.updateIssueField(id, field, value);
    await reload();
  };

  const { setContextIssue } = ws;
  useEffect(() => {
    setContextIssue(issue);
  }, [issue, setContextIssue]);
  useEffect(() => () => setContextIssue(null), [setContextIssue]);

  const keymap: Keymap = {
    Escape: () => router.push("/"),
    b: () => issue && ws.openSendToBaryon(issue),
    i: () => auth.currentUser && void update("assigneeId", auth.currentUser.id),
  };
  for (const option of STATUS_OPTIONS) keymap[`s ${option.key}`] = () => void update("status", option.value);
  for (const option of PRIORITY_OPTIONS) keymap[`p ${option.key}`] = () => void update("priority", option.value);
  useKeymap(keymap);

  if (loading) {
    return (
      <div className="flex flex-col gap-3 p-10">
        <div className="skeleton h-6 w-1/2 rounded" />
        <div className="skeleton h-4 w-1/3 rounded" />
      </div>
    );
  }
  if (!issue) {
    return (
      <EmptyState title={error ?? "Issue not found"}>
        <Link href="/" className="text-muted hover:text-ink">Back to issues</Link>
      </EmptyState>
    );
  }

  const canEdit = Boolean(auth.currentUser);
  const tabHref = (t: Tab) => `/issues/${issue.id}?tab=${t}`;

  return (
    <>
      <PageHeader>
        <Crumbs
          items={[
            { label: <><ProjectTile projectId={issue.projectId} />{issue.project.name}</>, href: "/" },
            { label: issue.id },
          ]}
        />
        <IconButton
          label="Copy link"
          onClick={() => {
            void navigator.clipboard?.writeText(window.location.href);
            baryonActions.toast("Copied the issue link");
          }}
        >
          <LinkIcon size={14} />
        </IconButton>
        <span className="flex-1" />
        {session && <SessionStatusPill session={session} />}
        {session && (
          // TODO(builder): deep link into the session's chat in Baryon.
          <button type="button" onClick={() => baryonActions.toast("Placeholder: opens this session's chat in Baryon.")} className={buttonClass("outline")}>
            <ExternalIcon size={13} />
            Open in Baryon
          </button>
        )}
        {session && (session.state === "working" || session.state === "needs_you" || session.state === "queued") && (
          <Button variant="danger" onClick={() => baryonActions.stopSession(session.id)}>
            <StopIcon />
            Stop
          </Button>
        )}
        {!session && canEdit && (
          <Button onClick={() => ws.openSendToBaryon(issue)}>
            <BaryonGlyph size={14} />
            Send to Baryon
            <span className="kbd">B</span>
          </Button>
        )}
        <Menu
          label="More actions"
          align="right"
          disabled={!canEdit}
          onSelect={(value) => {
            if (value === "delete") void actions.deleteIssue(issue.id);
          }}
          options={[{ value: "delete", label: "Delete issue", icon: <TrashIcon size={14} /> }]}
          triggerClassName="h-7 w-7 justify-center text-faint"
        >
          <MoreIcon />
        </Menu>
      </PageHeader>

      <div className="flex min-h-0 flex-1 flex-wrap overflow-auto">
        <article className="min-w-0 flex-[999_1_480px] px-6 pb-8 pt-7 sm:px-10">
          <div className="mx-auto flex max-w-[760px] flex-col">
            <TitleEditor issue={issue} canEdit={canEdit} onSave={(title) => void update("title", title)} />

            <nav aria-label="Issue sections" className="mb-5 mt-4 flex gap-1 border-b border-line">
              <TabLink href={tabHref("session")} active={tab === "session"}>Session</TabLink>
              <TabLink href={tabHref("details")} active={tab === "details"}>Description</TabLink>
              <TabLink href={tabHref("activity")} active={tab === "activity"}>Activity</TabLink>
              <TabLink href={tabHref("code")} active={tab === "code"}>Code</TabLink>
            </nav>

            {tab === "session" &&
              (session ? (
                <SessionPanel session={session} />
              ) : (
                <div className="flex flex-col items-start gap-3 rounded-[10px] border bg-surface border-line-strong p-5">
                  <p className="text-[13px] text-soft">Baryon isn’t working on this issue.</p>
                  <p className="text-xs text-faint">Send it to Baryon to start a work session. You choose how much it may do without asking.</p>
                  <Button variant="primary" disabled={!canEdit} onClick={() => ws.openSendToBaryon(issue)}>
                    <BaryonGlyph size={14} />
                    Send to Baryon
                  </Button>
                </div>
              ))}

            {tab === "details" && (
              <>
                <DescriptionEditor issue={issue} canEdit={canEdit} onSave={(description) => void update("description", description)} />
                <Comments
                  issue={issue}
                  currentUserId={auth.currentUser?.id ?? null}
                  onAdd={async (body) => {
                    await actions.addComment(issue.id, body);
                    await reload();
                  }}
                  onEdit={async (commentId, body) => {
                    await actions.editComment(issue.id, commentId, body);
                    await reload();
                  }}
                  onDelete={async (commentId) => {
                    await actions.deleteComment(issue.id, commentId);
                    await reload();
                  }}
                />
              </>
            )}

            {tab === "activity" && <ActivityList issue={issue} />}

            {tab === "code" && <CodeTab issueId={issue.id} />}
          </div>
        </article>

        <aside aria-label="Properties" className="flex max-w-full flex-[1_1_290px] flex-col gap-0.5 border-l border-line px-4 pb-6 pt-4">
          <SectionLabel>Properties</SectionLabel>
          <StatusMenu value={issue.status} disabled={!canEdit} onChange={(status) => void update("status", status)} />
          <PriorityMenu value={issue.priority} disabled={!canEdit} onChange={(priority) => void update("priority", priority)} />
          <AssigneeMenu
            value={issue.assigneeId}
            users={workspace.users}
            disabled={!canEdit}
            baryonActive={Boolean(session && session.state !== "done" && session.state !== "stopped")}
            onBaryon={() => ws.openSendToBaryon(issue)}
            onChange={(assigneeId) => void update("assigneeId", assigneeId)}
          />
          <DueDatePicker value={issue.dueDate} status={issue.status} disabled={!canEdit} onChange={(dueDate) => void update("dueDate", dueDate)} />

          <div className="mx-2 my-2.5 h-px bg-line" />
          <SectionLabel>Project</SectionLabel>
          <span className="flex h-8 items-center gap-2.5 px-2 text-ink-2">
            <ProjectTile projectId={issue.projectId} />
            {issue.project.name}
          </span>

          <SectionLabel>Git branch</SectionLabel>
          <BranchEditor issue={issue} canEdit={canEdit} onSave={(branch) => void update("gitBranch", branch)} />

          {session && (
            <>
              <div className="mx-2 my-2.5 h-px bg-line" />
              <SectionLabel>Baryon session</SectionLabel>
              <KeyValue k="Mode" v={{ ask: "Ask first", plan: "Plan first", run: "Run on its own" }[session.mode]} />
              <KeyValue k="Model" v={modelLabel(session)} />
              <KeyValue k="Slot" v={session.slot ? `${session.slot} of 3` : "Waiting"} />
              <KeyValue k="Running" v={session.startedAt ? `${formatRelative(session.startedAt)} · since ${new Date(session.startedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Not started"} />
              <KeyValue k="For" v={session.supervisor} />
              {baryon.providers[0] && session.provider === "claude" && (
                <div className="flex flex-col gap-1.5 px-2 pt-1.5">
                  <span className="flex justify-between text-xs text-faint">
                    <span>Claude 5-hour limit</span>
                    <span className="text-ink-2">{baryon.providers[0].percent}%</span>
                  </span>
                  <span className="h-1 overflow-hidden rounded bg-overlay">
                    <span className="block h-full bg-ink-2" style={{ width: `${baryon.providers[0].percent}%` }} />
                  </span>
                </div>
              )}
            </>
          )}

          {link && (
            <>
              <div className="mx-2 my-2.5 h-px bg-line" />
              <SectionLabel>Neutrino</SectionLabel>
              <KeyValue k="Repository" v={link.repo} mono />
              {link.branch && <KeyValue k="Branch" v={link.branch} mono />}
              {link.lastRun && (
                <KeyValue k="Last run" v={`Run #${link.lastRun.id} on ${link.lastRun.runner} · ${link.lastRun.state}`} tone={link.lastRun.state === "failed" ? "text-danger-ink" : undefined} />
              )}
              <div className="flex min-h-[30px] items-center gap-2.5 px-2">
                <span className="w-[74px] shrink-0 text-xs text-faint">Pull request</span>
                {link.prNumber ? (
                  <Link href={`/pulls/${link.prNumber}`} className="text-info-ink hover:underline">#{link.prNumber} · {link.prState}</Link>
                ) : (
                  <span className="text-faint">Not opened yet</span>
                )}
              </div>
            </>
          )}

          <div className="flex-1" />
          <div className="mt-3 flex flex-col gap-1 border-t border-line px-2 pt-3 text-xs text-faint">
            <span>Created{issue.creator ? ` by ${issue.creator.name}` : ""} · {formatShortDate(issue.createdAt)}</span>
            <span>Updated {formatRelative(issue.updatedAt)} ago</span>
          </div>
        </aside>
      </div>
    </>
  );
}

function KeyValue({ k, v, mono, tone }: { k: string; v: string; mono?: boolean; tone?: string }) {
  return (
    <div className="flex min-h-[30px] items-center gap-2.5 px-2">
      <span className="w-[74px] shrink-0 text-xs text-faint">{k}</span>
      <span className={cx("min-w-0 truncate text-ink-2", mono && "font-mono text-xs", tone)} title={v}>{v}</span>
    </div>
  );
}

function TitleEditor({ issue, canEdit, onSave }: { issue: Issue; canEdit: boolean; onSave: (title: string) => void }) {
  return (
    <input
      key={`${issue.id}-${issue.title}`}
      defaultValue={issue.title}
      readOnly={!canEdit}
      aria-label="Issue title"
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") {
          event.stopPropagation();
          event.currentTarget.value = issue.title;
          event.currentTarget.blur();
        }
      }}
      onBlur={(event) => {
        const next = event.currentTarget.value.trim();
        if (!next) event.currentTarget.value = issue.title;
        else if (next !== issue.title) onSave(next);
      }}
      className="w-full bg-transparent text-[22px] font-semibold leading-snug tracking-[-0.02em] text-ink focus:outline-none"
    />
  );
}

function DescriptionEditor({ issue, canEdit, onSave }: { issue: Issue; canEdit: boolean; onSave: (description: string | null) => void }) {
  return (
    <textarea
      key={`${issue.id}-${issue.updatedAt}`}
      defaultValue={issue.description ?? ""}
      readOnly={!canEdit}
      aria-label="Description"
      placeholder="Add a description…"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          event.currentTarget.blur();
        }
      }}
      onBlur={(event) => {
        const next = event.currentTarget.value || null;
        if (next !== issue.description) onSave(next);
      }}
      className="min-h-32 w-full resize-none bg-transparent text-[15px] leading-relaxed text-soft placeholder:text-ghost focus:outline-none"
    />
  );
}

function BranchEditor({ issue, canEdit, onSave }: { issue: Issue; canEdit: boolean; onSave: (branch: string | null) => void }) {
  return (
    <label className="flex h-8 items-center gap-2.5 rounded-md px-2 hover:bg-hover">
      <BranchIcon size={14} className="shrink-0 text-muted" />
      <input
        key={`${issue.id}-${issue.gitBranch}`}
        defaultValue={issue.gitBranch ?? ""}
        readOnly={!canEdit}
        placeholder="No branch linked"
        aria-label="Git branch"
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") event.stopPropagation();
        }}
        onBlur={(event) => {
          const next = event.currentTarget.value.trim() || null;
          if (next !== issue.gitBranch) onSave(next);
        }}
        className="min-w-0 flex-1 bg-transparent font-mono text-xs text-muted placeholder:text-ghost focus:text-ink focus:outline-none"
      />
    </label>
  );
}

function ActivityList({ issue }: { issue: Issue }) {
  if (issue.activities.length === 0) return <p className="text-[13px] text-faint">No activity yet.</p>;
  return (
    <ol className="flex flex-col gap-3.5">
      {issue.activities.map((activity) => (
        <li key={activity.id} className="flex items-center gap-2.5 text-[13px] text-faint">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3a3c42]" />
          <span className="flex-1 text-soft">{activity.action}</span>
          <span className="text-xs">{formatRelative(activity.timestamp)}</span>
        </li>
      ))}
    </ol>
  );
}

function CodeTab({ issueId }: { issueId: string }) {
  const baryon = useBaryon();
  const pull = pullForIssue(baryon, issueId);
  const link = linkForIssue(baryon, issueId);
  if (!pull) {
    return (
      <div className="flex flex-col gap-2 rounded-[10px] border bg-surface border-line-strong p-5 text-[13px]">
        <p className="text-soft">No pull request on Neutrino yet.</p>
        <p className="text-xs text-faint">
          {link?.branch
            ? `Commits on ${link.branch} show here once Baryon opens a pull request.`
            : "Name a branch after the issue (for example muo-3-…) and it links here automatically."}
        </p>
      </div>
    );
  }
  return (
    <Link href={`/pulls/${pull.number}`} className="flex flex-col gap-3 rounded-[10px] border border-transparent bg-surface p-4 hover:border-line-strong">
      <span className="flex flex-wrap items-center gap-2">
        <PullRequestIcon size={14} className="text-ok-ink" />
        <span className="font-medium text-ink">#{pull.number} {pull.title}</span>
        <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-medium text-ok-ink">{pull.state === "open" ? (pull.ready ? "Ready to merge" : "Open") : pull.state}</span>
      </span>
      <span className="font-mono text-xs text-muted">{pull.branch} → {pull.base} · +{pull.additions} −{pull.deletions}</span>
      <span className="flex flex-wrap gap-3 text-xs text-faint">
        {pull.checks.map((check) => (
          <span key={check.name} className="flex items-center gap-1.5">
            <span className={cx("h-1.5 w-1.5 rounded-full", check.state === "passed" ? "bg-ok" : check.state === "failed" ? "bg-danger" : "bg-warn")} />
            {check.name} · {check.runner}
          </span>
        ))}
      </span>
    </Link>
  );
}

function Comments({
  issue,
  currentUserId,
  onAdd,
  onEdit,
  onDelete,
}: {
  issue: Issue;
  currentUserId: string | null;
  onAdd: (body: string) => Promise<void>;
  onEdit: (commentId: string, body: string) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async () => {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await onAdd(body);
      setDraft("");
    } finally {
      setSending(false);
    }
  };

  return (
    <section aria-label="Comments" className="mt-6 flex flex-col">
      <div className="mb-4 h-px bg-line" />
      <h2 className="mb-3 text-sm font-semibold text-ink">
        Comments {issue.comments.length > 0 && <span className="font-normal text-faint">{issue.comments.length}</span>}
      </h2>
      <div className="flex flex-col gap-3">
        {issue.comments.map((comment) => (
          <CommentCard
            key={comment.id}
            comment={comment}
            canModify={canModifyComment(comment.authorId, currentUserId)}
            onEdit={(body) => onEdit(comment.id, body)}
            onDelete={() => onDelete(comment.id)}
          />
        ))}
      </div>
      {currentUserId && (
        <form
          className="mt-3 flex flex-col rounded-lg bg-surface"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <textarea
            value={draft}
            maxLength={MAX_COMMENT_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                void submit();
              }
              if (event.key === "Escape") event.stopPropagation();
            }}
            aria-label="Leave a comment"
            placeholder="Leave a comment…"
            className="min-h-16 resize-none bg-transparent px-3.5 py-3 text-[13px] text-ink placeholder:text-ghost focus:outline-none"
          />
          <div className="flex items-center justify-end gap-2 px-2.5 py-2">
            <span className="text-xs text-faint">⌘↵</span>
            <button type="submit" disabled={!draft.trim() || sending} className={buttonClass("outline")}>{sending ? "Posting…" : "Comment"}</button>
          </div>
        </form>
      )}
    </section>
  );
}

function CommentCard({ comment, canModify, onEdit, onDelete }: { comment: IssueComment; canModify: boolean; onEdit: (body: string) => Promise<void>; onDelete: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);
  const author = comment.author?.name ?? "Former member";

  return (
    <div className="group flex flex-col gap-2 rounded-[10px] border border-transparent bg-raised px-3.5 py-3">
      <div className="flex items-center gap-2">
        <Avatar name={author} size={20} />
        <span className="font-medium text-ink-2">{author}</span>
        <span className="text-xs text-faint">{formatRelative(comment.createdAt)}{comment.editedAt ? " · edited" : ""}</span>
        <span className="flex-1" />
        {canModify && !editing && (
          <span className="flex opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
            <IconButton label="Edit comment" onClick={() => { setDraft(comment.body); setEditing(true); }}><PencilIcon size={13} /></IconButton>
            <IconButton label="Delete comment" onClick={() => void onDelete()}><TrashIcon size={13} /></IconButton>
          </span>
        )}
      </div>
      {editing ? (
        <div className="flex flex-col gap-2">
          <textarea
            autoFocus
            value={draft}
            maxLength={MAX_COMMENT_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                void onEdit(draft.trim()).then(() => setEditing(false));
              }
              if (event.key === "Escape") {
                event.stopPropagation();
                setEditing(false);
              }
            }}
            aria-label="Edit comment"
            className="min-h-14 resize-none rounded-md border border-line-strong bg-panel px-2.5 py-2 text-[13px] text-ink focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
            <Button variant="primary" disabled={!draft.trim()} onClick={() => void onEdit(draft.trim()).then(() => setEditing(false))}>Save</Button>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-wrap leading-relaxed text-soft">{comment.body}</p>
      )}
    </div>
  );
}
