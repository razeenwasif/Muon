"use client";

import { BranchIcon, CalendarIcon } from "@/app/_components/icons";
import { BaryonAvatar, Avatar, Chip, Dot, UnassignedAvatar, toneDot } from "@/app/_components/ui";
import { SESSION_LABEL, SESSION_TONE } from "@/app/_data/baryon-store";
import type { AgentSession } from "@/lib/baryon-types";
import { isIssueOverdue, type Issue } from "@/lib/vector-domain";

// Small pieces shared by list rows and board cards.

export function DueChip({ issue }: { issue: Issue }) {
  if (!issue.dueDate) return null;
  const overdue = isIssueOverdue(issue.dueDate, issue.status);
  return (
    <Chip className={overdue ? "border-transparent text-danger-ink" : undefined} title={overdue ? "Overdue" : "Due date"}>
      <CalendarIcon size={12} />
      {new Date(issue.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
    </Chip>
  );
}

export function BranchChip({ branch }: { branch: string | null }) {
  if (!branch) return null;
  return (
    <Chip className="max-w-48 font-mono text-[11px]" title={branch}>
      <BranchIcon size={11} />
      <span className="truncate">{branch}</span>
    </Chip>
  );
}

export function SessionChip({ session }: { session: AgentSession | null }) {
  if (!session || session.state === "done") return null;
  return (
    <Chip title={`Baryon: ${SESSION_LABEL[session.state]}`}>
      <Dot color={toneDot(SESSION_TONE[session.state])} pulse={session.state === "working"} />
      {session.state === "working" ? "Baryon" : SESSION_LABEL[session.state]}
    </Chip>
  );
}

export function AssigneeAvatar({ issue, session, size = 18 }: { issue: Issue; session: AgentSession | null; size?: number }) {
  if (session && session.state !== "done" && session.state !== "stopped") return <BaryonAvatar size={size} />;
  if (issue.assignee) return <Avatar name={issue.assignee.name} size={size} />;
  return <UnassignedAvatar size={size} />;
}
