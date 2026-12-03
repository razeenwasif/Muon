"use client";

// PLACEHOLDER DATA for the Baryon and Neutrino screens.
//
// Nothing here talks to Baryon or Neutrino yet. The builder replaces this
// module's data and actions with the real API (docs/baryon-neutrino-spec.md
// §4–§6) and keeps the exported hook and types. Every action says which route
// it stands in for, so the UI behaves while showing what isn't wired.
//
// Issue ids match the seeded database (MUO-1..3, KATA-1, ONYX-1) so links
// from these screens open real issues.

import { useSyncExternalStore } from "react";
import type {
  AgentApproval,
  AgentSession,
  ApprovalAnswer,
  BaryonDefaults,
  NeedsYouItem,
  NeutrinoLink,
  Plan,
  ProviderUsage,
  PullRequest,
  SessionMode,
} from "@/lib/baryon-types";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const minutesFromNow = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

type Toast = { id: number; text: string };

type BaryonState = {
  connected: boolean;
  sessions: AgentSession[];
  approvals: AgentApproval[];
  links: NeutrinoLink[];
  pulls: PullRequest[];
  plans: Plan[];
  providers: ProviderUsage[];
  defaults: BaryonDefaults;
  extraInbox: NeedsYouItem[];
  toasts: Toast[];
};

const initialState = (): BaryonState => ({
  connected: true,
  sessions: [
    {
      id: "ses_muo3",
      issueId: "MUO-3",
      issueTitle: "Implement local git watcher daemon",
      parentId: "ses_onyx1",
      supervisor: "Alice Vance",
      state: "needs_you",
      mode: "plan",
      provider: "claude",
      model: "Opus 5.5",
      auto: true,
      folder: "~/Development/Muon",
      branch: "muo-3-git-watcher",
      slot: 1,
      brief: "Watch git branch creation and merges and update issue statuses automatically.",
      startedAt: minutesAgo(46),
      updatedAt: minutesAgo(1),
      planApprovedBy: "Alice",
      steps: [
        { id: "s1", text: "Read the git sync route and issue status rules", state: "done", meta: "3 min" },
        { id: "s2", text: "Add a watcher that follows ref changes", state: "done", meta: "+214 −41" },
        { id: "s3", text: "Map branch and commit names to issue ids", state: "done", meta: "approved" },
        { id: "s4", text: "Install the file-watching library", state: "now", meta: "waiting for you" },
        { id: "s5", text: "Test merges and branch deletes", state: "todo" },
        { id: "s6", text: "Push the branch and open a pull request on Neutrino", state: "todo" },
      ],
      events: [
        { id: "e1", at: minutesAgo(44), kind: "plan", text: "Posted a plan of 6 steps. Alice approved it." },
        { id: "e2", at: minutesAgo(27), kind: "decision", text: "Decision: watch .git/refs instead of polling git log, so a status changes within a second of a push." },
        { id: "e3", at: minutesAgo(13), kind: "edit", text: "Edited 5 files in its own branch.", link: { label: "View changes", href: "/pulls/57" } },
        { id: "e4", at: minutesAgo(5), kind: "test", text: "Ran the tests in the sandbox: 48 passed." },
      ],
    },
    {
      id: "ses_onyx1",
      issueId: "ONYX-1",
      issueTitle: "Create document editor toolbar",
      supervisor: "Alice Vance",
      state: "needs_you",
      mode: "plan",
      provider: "codex",
      model: "gpt-6.1-sol",
      auto: true,
      folder: "~/Development/Onyx",
      branch: null,
      slot: 2,
      brief: "Rich text toolbar with bold, italic, code block and a markdown toggle, with shortcuts.",
      startedAt: minutesAgo(14),
      updatedAt: minutesAgo(12),
      steps: [
        { id: "s1", text: "Read the editor, the issue and related issues", state: "done" },
        { id: "s2", text: "Post a plan", state: "now", meta: "waiting for you" },
      ],
      events: [{ id: "e1", at: minutesAgo(12), kind: "plan", text: "Posted a plan of 4 sub-issues in 3 waves." }],
    },
    {
      id: "ses_kata1",
      issueId: "KATA-1",
      issueTitle: "Solve two-sum problem using HashMap",
      supervisor: "Bob Miller",
      state: "queued",
      mode: "run",
      provider: null,
      model: null,
      auto: true,
      folder: "~/Development/Kata",
      branch: "kata-1-two-sum",
      slot: null,
      brief: "Write tests and benchmark performance for the HashMap approach.",
      startedAt: null,
      updatedAt: minutesAgo(20),
      steps: [],
      events: [],
    },
    {
      id: "ses_muo2",
      issueId: "MUO-2",
      issueTitle: "Design premium dark-slate keyboard-first dashboard",
      supervisor: "Alice Vance",
      state: "ready_for_review",
      mode: "run",
      provider: "claude",
      model: "Opus 5.5",
      auto: false,
      folder: "~/Development/Muon",
      branch: "muo-2-dashboard",
      slot: null,
      brief: "Keyboard-first dashboard shell.",
      startedAt: minutesAgo(140),
      updatedAt: minutesAgo(60),
      steps: [
        { id: "s1", text: "Build the shell and list", state: "done" },
        { id: "s2", text: "Open a pull request on Neutrino", state: "done", meta: "PR #57" },
      ],
      events: [{ id: "e1", at: minutesAgo(60), kind: "pr", text: "Opened pull request #57.", link: { label: "PR #57", href: "/pulls/57" } }],
    },
  ],
  approvals: [
    {
      id: "apr_1",
      sessionId: "ses_muo3",
      issueId: "MUO-3",
      title: "Allow network access to install a package?",
      kind: "network",
      risk: "medium",
      tool: "run_command",
      detail: "npm install chokidar@4.0.3",
      reason: "Following ref changes reliably across macOS file events; writing it by hand would take most of the session. The version is pinned.",
      reach: "Outside the sandbox: network",
      macOnly: false,
      expiresAt: minutesFromNow(6.7),
    },
  ],
  links: [
    { issueId: "MUO-3", repo: "mini:muon", branch: "muo-3-git-watcher", prNumber: null, prState: null, lastRun: { id: 412, state: "passed", runner: "Graviton" } },
    { issueId: "MUO-2", repo: "mini:muon", branch: "muo-2-dashboard", prNumber: 57, prState: "open", lastRun: { id: 410, state: "passed", runner: "Graviton" } },
    { issueId: "MUO-1", repo: "mini:muon", branch: "muo-1-sqlite", prNumber: 51, prState: "merged", lastRun: { id: 380, state: "passed", runner: "Graviton" } },
  ],
  pulls: [
    {
      number: 57,
      issueId: "MUO-2",
      title: "Keyboard-first dashboard shell",
      state: "open",
      ready: true,
      repo: "mini:muon",
      branch: "muo-2-dashboard",
      base: "main",
      author: "Baryon for Alice Vance",
      sessionNote: "from MUO-2's session (Claude Code · Opus 5.5)",
      commits: 3,
      additions: 168,
      deletions: 22,
      files: [
        {
          path: "src/lib/command-ranking.ts",
          additions: 74,
          deletions: 0,
          lines: [
            { sign: "@", code: "@@ -0,0 +1,16 @@ export function rankIssues" },
            { sign: "+", new: 1, code: 'import type { Issue } from "@/lib/vector-domain";' },
            { sign: "+", new: 2, code: "" },
            { sign: "+", new: 3, code: "const HALF_LIFE_DAYS = 7;" },
            { sign: "+", new: 4, code: "" },
            { sign: "+", new: 5, code: "export function recencyScore(viewedAt: Date, now = new Date()) {" },
            { sign: "+", new: 6, code: "  const days = (now.getTime() - viewedAt.getTime()) / 86_400_000;" },
            { sign: "+", new: 7, code: "  return Math.pow(0.5, days / HALF_LIFE_DAYS);" },
            { sign: "+", new: 8, code: "}" },
            { sign: "+", new: 9, code: "" },
            { sign: "+", new: 10, code: "export function rankIssues(issues: Issue[], query: string) {" },
            { sign: "+", new: 11, code: "  return issues" },
            { sign: "+", new: 12, code: "    .map((issue) => ({ issue, score: match(issue, query) }))" },
            { sign: "+", new: 13, code: "    .filter((r) => r.score > 0)" },
            { sign: "+", new: 14, code: "    .map((r) => ({ ...r, score: r.score + recencyScore(r.issue.viewedAt) }))" },
            { sign: "+", new: 15, code: "    .sort((a, b) => b.score - a.score);" },
            { sign: "+", new: 16, code: "}" },
          ],
        },
        {
          path: "src/app/_components/command-menu.tsx",
          additions: 51,
          deletions: 18,
          lines: [
            { sign: "@", code: "@@ -40,9 +40,12 @@ export function CommandMenu" },
            { sign: " ", old: 40, new: 40, code: "  const results = useMemo(() => {" },
            { sign: "-", old: 41, code: "    return issues.filter((issue) => issue.title.includes(query));" },
            { sign: "+", new: 41, code: "    return rankIssues(issues, query).map((r) => r.issue);" },
            { sign: " ", old: 42, new: 42, code: "  }, [issues, query]);" },
          ],
        },
        { path: "src/app/_hooks/use-recent-issues.ts", additions: 28, deletions: 4, lines: [{ sign: "@", code: "@@ -1,4 +1,28 @@" }] },
        { path: "tests/ranking.test.mjs", additions: 15, deletions: 0, lines: [{ sign: "@", code: "@@ -0,0 +1,15 @@" }] },
      ],
      checks: [
        { name: "build", state: "passed", runner: "Graviton", duration: "1m 12s" },
        { name: "test", state: "passed", runner: "Graviton", duration: "2m 40s" },
        { name: "lint", state: "passed", runner: "host", duration: "18s" },
      ],
      secondOpinion: {
        model: "Codex · gpt-6.1-sol",
        verdict: "approve",
        notes: ["Ranking matches the issue's acceptance criteria", "1 note, not blocking"],
        inline: { file: "src/lib/command-ranking.ts", line: 3, text: "A 7-day half-life is fine, but read it from settings so the tests can pin it. Not blocking." },
      },
      reviewers: [{ name: "Alice Vance", state: "pending" }],
    },
  ],
  plans: [
    {
      issueId: "ONYX-1",
      issueTitle: "Create document editor toolbar",
      sessionId: "ses_onyx1",
      model: "Codex · gpt-6.1-sol",
      readNote: "Baryon read the issue, the repo and 6 related issues",
      summary:
        "Four sub-issues in three waves. Each one in a wave can run at the same time on its own branch; a later wave starts once the one it needs has merged.",
      waves: [
        {
          name: "Starts now",
          items: [
            { id: "ONYX-2", title: "Toolbar component and layout", detail: "Buttons for bold, italic, code block and the markdown toggle, with active states.", owner: "baryon", mode: "Own branch · Plan first", size: "~2 h", needs: [] },
            { id: "ONYX-3", title: "Editor commands", detail: "Commands the toolbar and shortcuts both call, with undo.", owner: "baryon", mode: "Own branch · Run on its own", size: "~1 h", needs: [] },
          ],
        },
        {
          name: "After wave 1 merges",
          items: [{ id: "ONYX-4", title: "Keyboard shortcuts", detail: "⌘B, ⌘I, ⌘E and ⌘⇧M, shown in the toolbar's tooltips.", owner: "baryon", mode: "Own branch · Plan first", size: "~1 h", needs: ["ONYX-3"] }],
        },
        {
          name: "Last",
          items: [{ id: "ONYX-5", title: "Toolbar visual pass", detail: "Spacing, icons and focus rings against the design.", owner: "Charlie Song", mode: "Kept for a person", size: "~2 h", needs: ["ONYX-2"] }],
        },
      ],
      questions: [{ id: "q1", text: "Should the markdown toggle remember its state per document, or for the whole app?", suggested: "Per document." }],
    },
  ],
  providers: [
    { provider: "claude", label: "42% of 5-hour limit", percent: 42 },
    { provider: "codex", label: "18% of 5-hour limit", percent: 18 },
    { provider: "antigravity", label: "6% of daily limit", percent: 6 },
  ],
  defaults: { mode: "plan", model: "auto", where: "own_branch", secondOpinion: true, openPullRequest: true, autoPickup: false },
  extraInbox: [
    { kind: "run_failed", id: "run_409", issueId: "MUO-3", runId: 409, title: "Git watcher test timed out on nexus", sub: "MUO-3 · 2nd failure this week", at: minutesAgo(120) },
  ],
  toasts: [],
});

// ---------------------------------------------------------------------------
// A tiny external store so every screen sees the same placeholder state.

let state = initialState();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const set = (next: Partial<BaryonState>) => {
  state = { ...state, ...next };
  emit();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

let toastId = 0;
function toast(text: string) {
  const id = ++toastId;
  set({ toasts: [...state.toasts, { id, text }] });
  window.setTimeout(() => set({ toasts: state.toasts.filter((t) => t.id !== id) }), 4200);
}

// ---------------------------------------------------------------------------
// Placeholder actions. Each names the route the builder wires it to.

export const baryonActions = {
  // TODO(builder): POST /api/issues/:id/baryon (spec §4) → Baryon `work` (§5)
  sendToBaryon(input: { issueId: string; issueTitle: string; brief: string; mode: SessionMode; model: string; where: "own_branch" | "this_folder"; supervisor: string }) {
    const busy = state.sessions.filter((s) => s.slot !== null).length;
    const slot = busy < 3 ? busy + 1 : null;
    const session: AgentSession = {
      id: `ses_${input.issueId.toLowerCase().replace(/[^a-z0-9]/g, "")}_${Date.now()}`,
      issueId: input.issueId,
      issueTitle: input.issueTitle,
      supervisor: input.supervisor,
      state: slot ? "working" : "queued",
      mode: input.mode,
      provider: input.model === "auto" ? null : (input.model.split(":")[0] as AgentSession["provider"]),
      model: input.model === "auto" ? null : input.model.split(":")[1] ?? null,
      auto: input.model === "auto",
      folder: "~/Development/Muon",
      branch: input.where === "own_branch" ? `${input.issueId.toLowerCase()}-${input.issueTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24).replace(/-$/, "")}` : null,
      slot,
      brief: input.brief,
      startedAt: slot ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString(),
      steps: input.mode === "plan" ? [{ id: "s1", text: "Read the issue and the code", state: "now" }, { id: "s2", text: "Post a plan", state: "todo" }] : [{ id: "s1", text: "Read the issue and the code", state: "now" }],
      events: [],
    };
    set({ sessions: [session, ...state.sessions.filter((s) => s.issueId !== input.issueId)] });
    toast(`Placeholder: sent ${input.issueId} to Baryon. Wire POST /api/issues/${input.issueId}/baryon.`);
  },

  // TODO(builder): POST /api/agent-approvals/:id/answer (spec §4–§5).
  // Allow waits for Baryon's Touch ID confirmation; Don't allow is final.
  answerApproval(id: string, answer: ApprovalAnswer) {
    if (answer === "deny") {
      set({ approvals: state.approvals.filter((a) => a.id !== id) });
      toast("Placeholder: refused. Wire POST /api/agent-approvals/:id/answer.");
      return;
    }
    set({ approvals: state.approvals.map((a) => (a.id === id ? { ...a, confirming: true } : a)) });
    toast("Confirm with Touch ID in Baryon… (placeholder: confirms in 2 s)");
    window.setTimeout(() => {
      const approval = state.approvals.find((a) => a.id === id);
      set({
        approvals: state.approvals.filter((a) => a.id !== id),
        sessions: state.sessions.map((s) =>
          s.id === approval?.sessionId
            ? {
                ...s,
                state: "working",
                steps: s.steps.map((step) => (step.state === "now" ? { ...step, meta: "running" } : step)),
              }
            : s
        ),
      });
    }, 2000);
  },

  // TODO(builder): POST /api/agent-sessions/:id/messages
  messageSession(sessionId: string, body: string) {
    set({
      sessions: state.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, events: [...s.events, { id: `m${Date.now()}`, at: new Date().toISOString(), kind: "note", text: `You: ${body}` }] }
          : s
      ),
    });
    toast("Placeholder: message added locally. Wire POST /api/agent-sessions/:id/messages.");
  },

  // TODO(builder): POST /api/agent-sessions/:id/stop
  stopSession(sessionId: string) {
    set({ sessions: state.sessions.map((s) => (s.id === sessionId ? { ...s, state: "stopped", slot: null } : s)) });
    toast("Placeholder: stopped. Wire POST /api/agent-sessions/:id/stop.");
  },

  // TODO(builder): POST /api/plans/:sessionId/approve
  approvePlan(issueId: string) {
    set({
      plans: state.plans.filter((p) => p.issueId !== issueId),
      sessions: state.sessions.map((s) => (s.issueId === issueId ? { ...s, state: "working" } : s)),
    });
    toast("Placeholder: plan approved. Wire POST /api/plans/:sessionId/approve to create sub-issues.");
  },

  rejectPlan(issueId: string) {
    set({ plans: state.plans.filter((p) => p.issueId !== issueId) });
    toast("Placeholder: plan rejected.");
  },

  // TODO(builder): POST /api/issues/:id/pr/merge (Neutrino signs after Touch ID)
  mergePullRequest(number: number) {
    set({ pulls: state.pulls.map((p) => (p.number === number ? { ...p, state: "merged" } : p)) });
    toast("Placeholder: merged. Wire POST /api/issues/:id/pr/merge; Neutrino asks for Touch ID.");
  },

  // TODO(builder): POST /api/issues/:id/pr/request-changes
  requestChanges(number: number) {
    toast(`Placeholder: review for PR #${number} would go back to its Baryon session.`);
  },

  markReviewed(issueId: string) {
    set({ sessions: state.sessions.map((s) => (s.issueId === issueId ? { ...s, state: "done" } : s)) });
    toast("Placeholder: marked done.");
  },

  dismissInboxItem(id: string) {
    set({ extraInbox: state.extraInbox.filter((item) => item.id !== id) });
  },

  setDefaults(next: Partial<BaryonDefaults>) {
    set({ defaults: { ...state.defaults, ...next } });
  },

  toast,
};

// ---------------------------------------------------------------------------
// Selectors

export function useBaryon() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => state);
  return snapshot;
}

export const sessionForIssue = (s: BaryonState, issueId: string) => s.sessions.find((session) => session.issueId === issueId) ?? null;
export const approvalsForSession = (s: BaryonState, sessionId: string) => s.approvals.filter((a) => a.sessionId === sessionId);
export const linkForIssue = (s: BaryonState, issueId: string) => s.links.find((link) => link.issueId === issueId) ?? null;
export const pullForIssue = (s: BaryonState, issueId: string) => s.pulls.find((pull) => pull.issueId === issueId) ?? null;
export const pullByNumber = (s: BaryonState, number: number) => s.pulls.find((pull) => pull.number === number) ?? null;
export const planForIssue = (s: BaryonState, issueId: string) => s.plans.find((plan) => plan.issueId === issueId) ?? null;
export const runningSessions = (s: BaryonState) => s.sessions.filter((session) => session.slot !== null).sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0));

export function needsYou(s: BaryonState): NeedsYouItem[] {
  const items: NeedsYouItem[] = [];
  for (const approval of s.approvals) {
    const session = s.sessions.find((x) => x.id === approval.sessionId);
    items.push({ kind: "approval", id: approval.id, approval, issueTitle: session?.issueTitle ?? approval.issueId, at: approval.expiresAt });
  }
  for (const plan of s.plans) {
    items.push({ kind: "plan", id: `plan_${plan.issueId}`, issueId: plan.issueId, title: `${plan.issueTitle}: ${plan.waves.reduce((n, w) => n + w.items.length, 0)} sub-issues`, sub: `Plan first · ${plan.model}`, at: "" });
  }
  for (const session of s.sessions.filter((x) => x.state === "ready_for_review")) {
    items.push({ kind: "review", id: `review_${session.id}`, issueId: session.issueId, title: session.issueTitle, sub: "Finished · only you can mark it done", at: session.updatedAt });
  }
  for (const pull of s.pulls.filter((p) => p.state === "open" && p.ready)) {
    items.push({ kind: "merge", id: `merge_${pull.number}`, issueId: pull.issueId, prNumber: pull.number, title: pull.title, sub: `${pull.checks.length} checks passed · second opinion ${pull.secondOpinion?.verdict === "approve" ? "approved" : "pending"}`, at: "" });
  }
  return [...items, ...s.extraInbox];
}

export const SESSION_TONE = {
  queued: "neutral",
  working: "info",
  needs_you: "warn",
  ready_for_review: "violet",
  stopped: "neutral",
  failed: "danger",
  done: "ok",
} as const;

export const SESSION_LABEL = {
  queued: "Queued",
  working: "Working",
  needs_you: "Needs you",
  ready_for_review: "Ready for review",
  stopped: "Stopped",
  failed: "Failed",
  done: "Done",
} as const;
