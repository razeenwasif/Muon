// Shapes for Muon's Baryon (agent harness) and Neutrino (VCS) features.
// They follow docs/baryon-neutrino-spec.md §3; the UI reads only these types,
// so wiring the real API means returning the same shapes.

export type SessionMode = "ask" | "plan" | "run";
export type SessionState = "queued" | "working" | "needs_you" | "ready_for_review" | "stopped" | "failed" | "done";
export type Provider = "claude" | "codex" | "antigravity";
export type StepState = "todo" | "now" | "done";
export type Risk = "low" | "medium" | "high";
export type ApprovalAnswer = "allow" | "allow_session" | "deny";

export const MODE_LABEL: Record<SessionMode, string> = {
  ask: "Ask first",
  plan: "Plan first",
  run: "Run on its own",
};

export const MODE_DESCRIPTION: Record<SessionMode, string> = {
  ask: "Asks before each change and command",
  plan: "Posts a plan; nothing changes until you approve it",
  run: "Edits and runs in the sandbox; network still asks",
};

export const PROVIDER_LABEL: Record<Provider, string> = {
  claude: "Claude Code",
  codex: "Codex",
  antigravity: "Antigravity",
};

export type AgentStep = { id: string; text: string; state: StepState; meta?: string };

export type AgentEvent = {
  id: string;
  at: string; // ISO time
  kind: "plan" | "decision" | "edit" | "test" | "push" | "pr" | "question" | "note";
  text: string;
  link?: { label: string; href: string };
};

export type AgentApproval = {
  id: string;
  sessionId: string;
  issueId: string;
  title: string;
  kind: "command" | "edit" | "network" | "plan" | "session" | "outside";
  risk: Risk;
  tool?: string;
  detail?: string; // command, diff or plan text, as Baryon sent it
  reason?: string;
  reach: string; // e.g. "Outside the sandbox: network"
  macOnly: boolean;
  expiresAt: string; // 8 minutes after it was asked; no answer counts as no
  // While Muon waits for Baryon's Touch ID confirmation of an Allow.
  confirming?: boolean;
};

export type AgentSession = {
  id: string;
  issueId: string;
  issueTitle: string;
  parentId?: string;
  supervisor: string;
  state: SessionState;
  mode: SessionMode;
  provider: Provider | null;
  model: string | null;
  auto: boolean;
  folder: string;
  branch: string | null;
  slot: number | null;
  brief: string;
  startedAt: string | null;
  updatedAt: string;
  planApprovedBy?: string;
  steps: AgentStep[];
  events: AgentEvent[];
};

export type ProviderUsage = { provider: Provider; label: string; percent: number };

export type BaryonDefaults = {
  mode: SessionMode;
  model: "auto" | string;
  where: "own_branch" | "this_folder";
  secondOpinion: boolean;
  openPullRequest: boolean;
  autoPickup: boolean;
};

export type NeutrinoLink = {
  issueId: string;
  repo: string;
  branch: string | null;
  prNumber: number | null;
  prState: "open" | "merged" | "closed" | null;
  lastRun: { id: number; state: "queued" | "running" | "passed" | "failed"; runner: string } | null;
};

export type DiffLine = { sign: "+" | "-" | " " | "@"; old?: number; new?: number; code: string };

export type PullRequest = {
  number: number;
  issueId: string;
  title: string;
  state: "open" | "merged" | "closed";
  ready: boolean;
  repo: string;
  branch: string;
  base: string;
  author: string; // "Baryon for Alice Vance"
  sessionNote: string;
  commits: number;
  additions: number;
  deletions: number;
  files: Array<{ path: string; additions: number; deletions: number; lines: DiffLine[] }>;
  checks: Array<{ name: string; state: "passed" | "failed" | "running"; runner: string; duration: string }>;
  secondOpinion: { model: string; verdict: "approve" | "changes"; notes: string[]; inline?: { file: string; line: number; text: string } } | null;
  reviewers: Array<{ name: string; state: "pending" | "approved" | "changes" }>;
};

export type PlanItem = {
  id: string;
  title: string;
  detail: string;
  owner: "baryon" | string;
  mode: string;
  size: string;
  needs: string[];
};

export type Plan = {
  issueId: string;
  issueTitle: string;
  sessionId: string;
  model: string;
  readNote: string;
  summary: string;
  waves: Array<{ name: string; items: PlanItem[] }>;
  questions: Array<{ id: string; text: string; suggested?: string }>;
};

export type NeedsYouItem =
  | { kind: "approval"; id: string; approval: AgentApproval; issueTitle: string; at: string }
  | { kind: "plan"; id: string; issueId: string; title: string; sub: string; at: string }
  | { kind: "review"; id: string; issueId: string; title: string; sub: string; at: string }
  | { kind: "merge"; id: string; issueId: string; prNumber: number; title: string; sub: string; at: string }
  | { kind: "run_failed"; id: string; issueId: string; runId: number; title: string; sub: string; at: string };
