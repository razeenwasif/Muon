# Muon × Baryon × Neutrino — builder spec

Muon (formerly Vector) is the issue tracker. **Baryon** (repo: Fairy, formerly Lyra) is the agent harness that runs work sessions. **Neutrino** is the self-hosted VCS (`neutrinod`, `ntr`). This spec turns Muon into the place where a person hands issues to Baryon, watches the work, answers its questions, and merges the result on Neutrino.

Mock screens: the **Baryon + Neutrino** page of the Muon UI Mocks canvas (https://claude.ai/artifact/6XJV6Xr6nHGB9iKeZvoJkE). Screens are numbered 1–6 there in build order. The **Core UI** page is the Linear-style base (black main panel, Inter, indigo `#5e6ad2` accent) and lands first.

## 0. Before any of this

1. **Rename Vector → Muon** everywhere: `package.json` name, `<title>`, README/PROGRESS/DESKTOP docs, desktop build product name and bundle id, seed data (project `VEC` → `MUO`, name "Muon", demo emails `@muon.local`), the `vector-domain.ts` / `vector-api.ts` module names (→ `muon-*`), and the `x-vector-action` header (→ `x-muon-action`, accept both for one release).
2. **Core UI** from the canvas: sidebar, list grouped by status, board, issue page, ⌘K menu, new-issue modal, sign-in.
3. **App icon**: concept A (white μ cut out of a white disk, with a track, on a black tile) unless the owner picks another from the App icon page. Use it for the favicon, the Electron app icon and the sidebar mark.

## 1. Terms (as Baryon uses them)

| Term | Meaning in Baryon | In Muon |
|---|---|---|
| Work session | A chat tied to a folder; Baryon's tools read, edit and run commands there | One per issue sent to Baryon |
| Mode | `ask` (Ask first), `plan` (Plan first), `run` (Run on its own) | Chosen when sending; shown on the issue |
| Own branch | `own_branch`: a worktree made when the first turn starts | The issue's Neutrino branch, `muo-<n>-<slug>` |
| Slots | At most 3 work turns at once, one per chat and one per folder | Shown as 3 slots; extra sessions queue |
| Approval | `Approvals.ask` request: title, detail/command/plan/diff, risk, tool, on whose behalf; 8 min without an answer = no | Shown inline on the issue and in Needs you |
| Ready for review | Finished work; only the person can mark it done | An issue state and an inbox item |
| Second opinion | Another provider reviews the work | A step before the PR; shown on the PR |
| Provider · model | Claude Code, Codex, Antigravity; Auto picks the model | Shown on sessions; "Auto" by default |

## 2. Screens

### 1 · Issue with a live Baryon session (`AgentSession`)
- The header shows a status pill: working (blue, pulsing), needs you (amber), ready for review (violet), stopped (gray). It also has **Open in Baryon**, a deep link to the session's chat, and **Stop**.
- The issue gets tabs: **Session** · Description · Activity · **Code**. Code is the Neutrino PR view, screen 4.
- The session strip shows the mode and who approved the plan, provider · model, and folder @ branch.
- **What Baryon is doing**: Baryon's task checklist with done / current (spinner) / not started. Each item can have a meta line (duration, "+214 −41", "waiting for you").
- **Inline approval card**: title, risk badge, command or diff in a code block, the tool, where it reaches (sandbox / network / outside), the session, provider · model, Baryon's reason, and a countdown to the 8-minute timeout. Buttons: Allow · Allow for this session · Don't allow. See §5 for how answers are confirmed.
- **Decisions and updates**: a timestamped feed of Baryon's decisions, edits (linking to the diff), test runs and plan events.
- **Message box**: sends the user's message into the session's chat. It is the user's own message, not a note from another session.
- The properties panel gets a **Baryon session** block (mode, model, slot, running time, "started by", provider usage bar) and a **Neutrino** block (repository, branch, last run, pull request).

### 2 · Needs you (`Inbox`, replaces Inbox)
- One queue with two groups. **From Baryon**: approvals, plans to approve, ready for review, questions. **From Neutrino**: PRs ready to merge, failed runs, deploys waiting for approval.
- The list is on the left and the selected item on the right. An approval shows: what it will run, why, a facts grid (tool, reach, session, model, folder, branch) and "just before this" (its last 3 steps).
- Keys: J/K move, A allow, D don't allow, E mark done.
- Items leave when answered anywhere: Muon, Baryon, the companion or the phone. The sidebar badge counts open items.

### 3 · Send to Baryon (`Delegate`)
- Opened from an issue: ⌘K "Send to Baryon", key **B**, or the assignee picker, where **Baryon** is an assignee next to people.
- **Brief**: built from the title, description and acceptance criteria; editable. This is the session's first message.
- **Mode**: three radio cards. The default comes from Sessions → Defaults (Plan first).
- **Where**: Neutrino repository plus "own branch from <base>" (shows the branch name), or "this folder". The folder is the working copy registered with `ntr repo add` that matches the repository.
- **Model**: Auto, or a specific provider · model. Shows the provider's usage limit.
- **When it's done**: push and open a PR (`ntr pr create`), second opinion first, move to In Review, and merge when checks pass *and* a person approves.
- The footer shows slot use ("2 of 3 busy — starts now" / "queued, 2nd in line").
- On send: the assignee becomes Baryon with `supervisor = current user`, status moves to In Progress, and the issue opens to the Session tab.

### 4 · Neutrino pull request (`PullRequest`)
- Reached from an issue's Code tab, from Needs you, or from the sidebar under Neutrino → Pull requests.
- Header: title, state, `branch → base`, author ("Baryon for <person>, from <issue>'s session (provider · model)"), commits and line counts. Tabs: Conversation · Files · Checks · Commits.
- Files: a changed-file list with +/− and a unified diff (add `#0b2015`, delete `#2a0f12`). Second-opinion comments appear inline, marked with the model.
- Right column: checks with where each ran (Graviton / nexus / host) and how long it took, the second-opinion verdict, reviewers, **Approve and merge** (Neutrino signs with the person's key after Touch ID) and **Request changes from Baryon**, which sends the review back to the same session as a message.
- Merging closes the issue. This view mirrors Neutrino; it is not a second source of truth.

### 5 · Baryon sessions (`Sessions`)
- **Slots**: 3 cards (working / needs you / free, with what's next in the queue).
- **Table** of today's sessions: issue (side sessions indented under the session that started them), state, mode, model, branch, updated.
- Right column:
  - The connection to Baryon (socket and status).
  - Provider usage bars.
  - Defaults for sent issues: mode, model, where, second opinion, when done.
  - **Pick up labelled issues** (off by default): Todo issues labelled `baryon` go to the next free slot.

### 6 · Plan first: split into sessions (`Plan`)
- When a Plan-first session posts its plan for a big issue, Muon shows it as waves of proposed sub-issues. Each card shows: id to be created, title, detail, who does it (Baryon or a person), mode, rough size, and what it needs.
- Baryon's open questions appear with an answer box. Answers go back into the session.
- **Approve plan**: creates the sub-issues under the parent (needs the parent/child relation, MUO-15), approves the plan in Baryon, and starts wave 1 as side sessions on their own branches. Later waves start when what they need has merged on Neutrino.
- Buttons: Reject · Ask for changes (opens the session to reply) · Approve plan (⌘↵).

## 3. Data model (Prisma, SQLite)

```prisma
model AgentSession {
  id            String   @id            // Baryon's session id
  issueId       String
  issue         Issue    @relation(fields: [issueId], references: [id], onDelete: Cascade)
  parentId      String?                 // side session: the session that started it
  supervisorId  String?                 // the person it works for
  state         String                  // queued | working | needs_you | ready_for_review | stopped | failed | done
  mode          String                  // ask | plan | run
  provider      String?                 // claude | codex | antigravity
  model         String?                 // e.g. "Opus 5.5"; null with Auto until chosen
  auto          Boolean  @default(true)
  folder        String
  branch        String?
  slot          Int?                    // 1..3 while running
  brief         String
  startedAt     DateTime?
  updatedAt     DateTime @updatedAt
  steps         AgentStep[]
  approvals     AgentApproval[]
  events        AgentEvent[]
}

model AgentStep {          // Baryon's task checklist, replaced on each update
  id        String @id @default(uuid())
  sessionId String
  session   AgentSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  position  Int
  text      String
  state     String       // todo | now | done
  meta      String?
}

model AgentApproval {      // a mirror of Baryon's request; Baryon stays authoritative
  id         String   @id             // Baryon's request id
  sessionId  String
  session    AgentSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  title      String
  kind       String                   // command | edit | network | plan | session | outside | ...
  risk       String                   // low | medium | high
  tool       String?
  detail     String?                  // command, diff or plan text, as Baryon sent it
  reason     String?
  macOnly    Boolean  @default(false)  // can be refused anywhere, allowed only at the Mac
  expiresAt  DateTime
  answer     String?                  // allow | allow_session | deny | timeout
  answeredBy String?                  // muon+touchid | muon (refusals) | baryon | companion | phone
  answeredAt DateTime?
}

model AgentEvent {         // Decisions and updates feed
  id        String   @id @default(uuid())
  sessionId String
  session   AgentSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  kind      String   // plan | decision | edit | test | push | pr | question | note
  text      String
  link      String?
  at        DateTime @default(now())
}

model NeutrinoLink {       // one per issue that has code
  issueId    String  @id
  issue      Issue   @relation(fields: [issueId], references: [id], onDelete: Cascade)
  repo       String          // e.g. "mini:muon" or a hosted path
  branch     String?
  prNumber   Int?
  prState    String?         // open | merged | closed
  lastRunId  Int?
  lastRunState String?       // queued | running | passed | failed
  updatedAt  DateTime @updatedAt
}
```

Also on `Issue`: `parentId` (sub-issues), `assigneeKind` (`user` | `baryon`), and `supervisorId`. Keep `gitBranch` for one release, then fold it into `NeutrinoLink.branch`.

## 4. Muon API (new routes)

All mutations keep the same-origin and `x-muon-action` checks.

- `POST /api/issues/:id/baryon`: send to Baryon `{ brief, mode, where, base, model, secondOpinion, after: { pr, review, merge } }` → AgentSession.
- `POST /api/agent-sessions/:id/messages` `{ body }` · `POST /api/agent-sessions/:id/stop`
- `POST /api/agent-approvals/:id/answer` `{ answer }`: forwards to Baryon (see §5); returns the new state.
- `GET /api/agent-sessions?state=` · `GET /api/agent-sessions/:id` (steps, approvals, events)
- `GET /api/needs-you`: Baryon approvals/plans/ready-for-review plus Neutrino merges/runs/deploys, sorted by urgency, then age.
- `GET /api/events` (Server-Sent Events): `session`, `step`, `approval`, `event` and `neutrino` updates. The client patches its state in place; there is no polling.
- `POST /api/plans/:sessionId/approve` `{ answers }`: creates sub-issues and starts wave 1.
- `GET /api/issues/:id/pr` · `POST /api/issues/:id/pr/merge` · `POST /api/issues/:id/pr/request-changes` `{ body }`

## 5. Baryon contract

Model it on Baryon's existing Electron link (`desktop/electron-link.mjs`, see Fairy's README "Electron"): a Unix socket in Baryon's data folder (`muon.sock`, mode 0600) carrying lines of JSON. This needs a small addition in the Fairy repo; it is not there today.

- **Muon → Baryon:** `hello`; `work { id, folder, prompt, mode, where: "own_branch" | "this_folder", base, model | "auto", context: { issue, url } }`; `message { session, body }`; `stop { session }`; `answer { approval, answer }`.
- **Baryon → Muon:** `started { session, slot | queued }`; `tasks { session, items[] }`; `step`/`event { session, kind, text, link }`; `approval { session, request }` (Baryon's request shape: title, detail/command/plan/diff, risk, tool, on whose behalf, expiresAt, macOnly); `approval_closed { id, answer, by }`; `state { session, state }`; `done | error { session, … }`.
- **Answering approvals (decided).** Baryon's rule is that a linked app "can show an approval but never answer one", so that no program on the Mac can approve a step on its own. Muon keeps that rule like this:
  - **Allow** and **Allow for this session** in Muon send `answer`. Baryon treats it as a request, not an answer: it shows its own native Touch ID prompt naming the step (as the phone uses Face ID), and only a confirmed prompt allows the step. If the prompt is cancelled or fails, the approval stays open. Muon shows "Confirm with Touch ID in Baryon…" until `approval_closed` arrives.
  - **Don't allow** needs no confirmation and is answered straight from Muon, as a phone can refuse anything.
  - The countdown keeps running during the prompt. An approval that times out while the prompt is open counts as no, as in Baryon today.
  - `macOnly` steps work the same way, because the Touch ID prompt is at the Mac.
  - Baryon's approvals log records these answers as `muon+touchid` (or `muon` for a refusal).
  - The Fairy repo needs this as part of the `muon.sock` work: an `answer` handler that runs the confirmation through `Approvals.ask`'s existing answer path.
- Baryon remains the source of truth for sessions and approvals. If the socket is down, Muon shows "Baryon not connected" and the session pages go read-only from the last known state.

## 6. Neutrino contract

Use `ntr` (or `~/.neutrino/neutrinod.sock` directly, as Fairy's `desktop/neutrino.mjs` does: JSON lines with request ids, forwarded over SSH from a workstation).

- Link an issue: the repository comes from the working copy's origin. The branch is created by Baryon's own-branch worktree, named `muo-<n>-<slug>`.
- Read: `ntr pr list`, `ntr runs`, PR diff and checks, and change events (watch). Update `NeutrinoLink`, then send SSE.
- Write: `ntr pr create <branch> -t <title>` (done by Baryon in-session when "open a PR" is ticked), merge (signed by Neutrino; Muon starts it, and Neutrino asks for Touch ID), deploy approvals.
- Commit and branch convention: an issue id in a branch or commit links it (Muon's existing git-sync rule), so `muo-14-…` links MUO-14 automatically.

## 7. Build order

1. Rename and Core UI (§0).
2. Baryon socket client and the Neutrino client in Muon's server (`src/lib/baryon.ts`, `src/lib/neutrino.ts`), the new models and SSE, and the addition to the Fairy repo for `muon.sock`.
3. Screen 3 (Send to Baryon) and screen 1 (Session tab).
4. Screen 2 (Needs you), with Allow confirmed by Touch ID in Baryon (§5).
5. Screen 4 (Pull request) and signed merge.
6. Screen 5 (Sessions) and auto-pickup.
7. Screen 6 (Plan → sub-issues). Needs sub-issues (MUO-15).

## 8. Out of scope for now

Running agents inside Muon itself. Muon never calls model APIs; Baryon does. Also out of scope: multi-user permissions for who may send to Baryon, per-session budgets beyond showing provider usage, and the iPhone.
