"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BaryonGlyph, CheckIcon } from "@/app/_components/icons";
import { formatRelative } from "@/app/_components/issue-options";
import { Button, Pill, buttonClass, cx } from "@/app/_components/ui";
import { approvalsForSession, baryonActions, useBaryon } from "@/app/_data/baryon-store";
import { MODE_LABEL, PROVIDER_LABEL, type AgentApproval, type AgentSession } from "@/lib/baryon-types";

export const modelLabel = (session: Pick<AgentSession, "provider" | "model" | "auto">) =>
  session.provider ? `${PROVIDER_LABEL[session.provider]} · ${session.model}${session.auto ? " · Auto" : ""}` : "Auto";

// Counts down to an approval's 8-minute timeout.
export function useCountdown(expiresAt: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);
  const left = Math.max(0, new Date(expiresAt).getTime() - now);
  const minutes = Math.floor(left / 60_000);
  const seconds = Math.floor((left % 60_000) / 1000);
  return { left, label: `${minutes}:${String(seconds).padStart(2, "0")}` };
}

const RISK_TONE = { low: "neutral", medium: "warn", high: "danger" } as const;

export function ApprovalCard({ approval, compact }: { approval: AgentApproval; compact?: boolean }) {
  const { left, label } = useCountdown(approval.expiresAt);
  return (
    <section aria-label="Approval needed" className="overflow-hidden rounded-[10px] border border-transparent bg-[#1a1509]">
      <div className="flex flex-wrap items-center gap-2 px-3.5 pt-3">
        <span className="h-[7px] w-[7px] rounded-full bg-warn" />
        <span className="font-semibold text-ink">{approval.title}</span>
        <Pill tone={RISK_TONE[approval.risk]}>{approval.risk[0].toUpperCase() + approval.risk.slice(1)} risk</Pill>
        <span className="flex-1" />
        <span className="text-xs text-[#b4a37a]">{left > 0 ? `No answer in ${label} counts as no` : "Timed out: counted as no"}</span>
      </div>
      {approval.detail && (
        <pre className="mx-3.5 my-2.5 whitespace-pre-wrap rounded-[7px] border bg-panel px-3 py-2.5 font-mono text-xs text-ink-2">{approval.detail}</pre>
      )}
      {!compact && (
        <p className="mx-3.5 mb-3 text-xs leading-relaxed text-muted">
          {approval.tool} · {approval.reach.toLowerCase()}{approval.reason ? `. Baryon’s reason: ${approval.reason}` : ""}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t px-3.5 py-2.5">
        {approval.confirming ? (
          <span className="flex items-center gap-2 text-xs text-warn-ink">
            <span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-t-warn" />
            Confirm with Touch ID in Baryon…
          </span>
        ) : (
          <>
            <Button variant="warn" onClick={() => baryonActions.answerApproval(approval.id, "allow")}>Allow</Button>
            <Button className="border-transparent" onClick={() => baryonActions.answerApproval(approval.id, "allow_session")}>Allow for this session</Button>
            <Button className="border-transparent" onClick={() => baryonActions.answerApproval(approval.id, "deny")}>Don’t allow</Button>
          </>
        )}
        <span className="flex-1" />
        <span className="text-xs text-faint">Allow is confirmed in Baryon · also on your iPhone</span>
      </div>
    </section>
  );
}

export function SessionStatusPill({ session }: { session: AgentSession }) {
  const done = session.steps.filter((s) => s.state === "done").length;
  const map = {
    working: <Pill tone="info" dot pulse>Baryon working · step {Math.min(done + 1, session.steps.length)} of {session.steps.length}</Pill>,
    needs_you: <Pill tone="warn" dot>Baryon needs you</Pill>,
    ready_for_review: <Pill tone="violet" dot>Ready for review</Pill>,
    queued: <Pill tone="neutral" dot>Queued for Baryon</Pill>,
    stopped: <Pill tone="neutral" dot>Stopped</Pill>,
    failed: <Pill tone="danger" dot>Session failed</Pill>,
    done: <Pill tone="ok" dot>Done</Pill>,
  };
  return map[session.state];
}

export function SessionPanel({ session }: { session: AgentSession }) {
  const baryon = useBaryon();
  const approvals = approvalsForSession(baryon, session.id);
  const [message, setMessage] = useState("");

  const send = () => {
    if (!message.trim()) return;
    baryonActions.messageSession(session.id, message.trim());
    setMessage("");
  };

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 rounded-[10px] border border-transparent bg-surface px-3.5 py-3 text-xs text-faint">
        <span className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
          <BaryonGlyph />
          Work session
        </span>
        <span>
          {MODE_LABEL[session.mode]}
          {session.planApprovedBy ? ` · plan approved by ${session.planApprovedBy}` : ""}
        </span>
        <span className="rounded-full border border-line-strong px-2 py-0.5 text-soft">{modelLabel(session)}</span>
        <span className="font-mono text-muted">
          {session.folder}
          {session.branch ? ` @ ${session.branch}` : ""}
        </span>
      </div>

      {session.state === "queued" && (
        <p className="mt-4 text-[13px] text-faint">Waiting for a free slot. Baryon runs at most three sessions at once.</p>
      )}

      {session.steps.length > 0 && (
        <>
          <h2 className="mb-2.5 mt-6 text-[13px] font-semibold text-ink">What Baryon is doing</h2>
          <ol className="flex flex-col gap-0.5">
            {session.steps.map((step) => (
              <li key={step.id} className={cx("flex min-h-8 items-center gap-2.5 rounded-[7px] px-2.5", step.state === "now" && "bg-info-soft")}>
                {step.state === "done" && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-status-done text-[#08090a]" aria-label="Done">
                    <CheckIcon size={11} strokeWidth={2.2} />
                  </span>
                )}
                {step.state === "now" && <span className="h-4 w-4 animate-spin rounded-full border-2 border-info-soft border-t-info" aria-label="In progress" />}
                {step.state === "todo" && <span className="h-4 w-4 rounded-full border-[1.5px] border-[#3a3c42]" aria-label="Not started" />}
                <span className={cx("flex-1", step.state === "done" ? "text-faint" : step.state === "now" ? "font-medium text-ink" : "text-muted")}>{step.text}</span>
                {step.meta && <span className="text-xs text-faint">{step.meta}</span>}
              </li>
            ))}
          </ol>
        </>
      )}

      {approvals.length > 0 && (
        <div className="mt-4 flex flex-col gap-3">
          {approvals.map((approval) => <ApprovalCard key={approval.id} approval={approval} />)}
        </div>
      )}

      {session.state === "ready_for_review" && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[10px] border border-transparent bg-violet-soft px-3.5 py-3">
          <span className="flex-1 text-[13px] text-violet-ink">Baryon finished. Only you can mark the work done.</span>
          <Button variant="primary" onClick={() => baryonActions.markReviewed(session.issueId)}>Mark done</Button>
        </div>
      )}

      {session.events.length > 0 && (
        <>
          <h2 className="mb-2.5 mt-6 text-[13px] font-semibold text-ink">Decisions and updates</h2>
          <ol className="flex flex-col">
            {session.events.map((event) => (
              <li key={event.id} className="flex gap-3 border-b border-line-soft py-2">
                <span className="w-11 shrink-0 text-xs tabular-nums text-faint">{formatRelative(event.at)}</span>
                <span className="flex-1 leading-relaxed text-soft">{event.text}</span>
                {event.link && (
                  <Link href={event.link.href} className="whitespace-nowrap text-xs text-info-ink hover:underline">{event.link.label}</Link>
                )}
              </li>
            ))}
          </ol>
        </>
      )}

      {session.state !== "done" && session.state !== "stopped" && (
        <form
          className="mt-4 flex flex-col rounded-lg border border-transparent bg-surface"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                send();
              }
            }}
            aria-label="Message the session"
            placeholder="Message this session… it reads it before its next step"
            className="min-h-14 resize-none bg-transparent px-3.5 py-3 text-[13px] text-ink placeholder:text-ghost focus:outline-none"
          />
          <div className="flex items-center gap-2 px-2.5 py-2">
            <span className="flex-1 text-xs text-faint">Goes to Baryon as your message in the session’s chat</span>
            <button type="submit" disabled={!message.trim()} className={buttonClass("outline")}>Send ⌘↵</button>
          </div>
        </form>
      )}
    </div>
  );
}
