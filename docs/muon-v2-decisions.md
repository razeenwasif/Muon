# Muon v2: decisions

Agreed 1 Dec 2026. These shape the rewrite and the agent features.

## Architecture
- **Core:** `muond`, a Rust daemon that owns SQLite, the issue model, events and every rule.
- **Where it runs:** the Mac mini is the server and holds the only database. The MacBook and iPhone are clients over paired TLS on Tailscale, reusing `neutrino-remote` (pairing codes, device tokens, pinned certificates).
- **Local agents:** Baryon reaches `muond` over a Unix socket, the same way `ntr` reaches `neutrinod`.
- **UI:** SwiftUI on the Mac and iOS, sharing a `MuonKit` package, as Neutrino does. This replaces the Electron and Next.js app.
- **iOS:** one control app for everything that needs you: Muon issues, Baryon approvals and Neutrino merges. The phone is woken by push notifications that carry no details; it then fetches the content over Tailscale. Approvals are signed with a Secure Enclave key after Face ID.

## Muon and Gluon
Muon owns the work and Gluon owns the knowledge. There is one approvals queue, which Muon owns, and only Muon starts agent work. The joint proposal is in `~/Development/Gluon/docs/gluon-muon-split.md`, approved on 1 Dec 2026. Gluon gets a separate, lightweight iPhone app with no agent features. Muon's iPhone app stays the one control app, and Gluon's proposals appear in its Needs you.

### What the shared audit format must have
Gluon needs these, per §3 of `~/Development/Gluon/docs/data-model.md`:
- **Envelope fields:** actor, device, issue, run, proposal, source/trust (provenance) and reason.
- **`run`:** a field of its own, not tucked inside another one. Rollback across apps keys on Muon's run ID.
- **Hash chain:** one per document. Gluon's `crates/gluon-core` uses a placeholder hash until the shared crate picks the real one.

## How agents use Muon
- **Intake:** agents can file issues and split them into sub-issues. Issues they file land in triage.
- **Pickup:** Baryon claims the highest-priority agent-ready issue whenever one of its three session slots is free.
- **Vague issues:** the agent asks its questions in the issue thread and waits. Muon shows a readiness score for each issue.
- **Done:** the agent makes a signed merge once the checks pass and a second-opinion model approves, and the issue closes.
- **Always waits for you:** spending money, deploys, and deleting data.
- **Budgets:** each issue has a cost limit and a cap on failed attempts, both with defaults you can change. Hitting either sends the issue to Needs you.
- **Working together:**
  - Blocking links: a blocked issue is queued when its blockers' pull requests merge.
  - A separate reviewer model on every pull request.
  - Handoffs between providers, with notes.
  - Sibling sub-issues run in parallel, each on its own branch.
- **Memory:** the issue keeps a distilled record: the plan, decisions, what was tried, and session summaries. Full transcripts stay in Baryon, linked from the issue.
- **Morning digest:** what merged and shipped, what's stuck and why, cost, and the issues agents filed.

- **Merges to main:** agents can merge to main without asking, once the checks pass and the reviewer model approves. Confirmed 1 Dec 2026.
