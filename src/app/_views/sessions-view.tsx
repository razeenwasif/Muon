"use client";

import Link from "next/link";
import { BaryonGlyph } from "@/app/_components/icons";
import { formatRelative } from "@/app/_components/issue-options";
import { modelLabel } from "@/app/_components/session-panel";
import { Pill, cx, toneDot } from "@/app/_components/ui";
import { SESSION_LABEL, SESSION_TONE, baryonActions, runningSessions, useBaryon } from "@/app/_data/baryon-store";
import { MODE_LABEL, PROVIDER_LABEL, type AgentSession } from "@/lib/baryon-types";

export function SessionsView() {
  const baryon = useBaryon();
  const running = runningSessions(baryon);
  const queued = baryon.sessions.filter((s) => s.state === "queued");
  const slots = [0, 1, 2].map((i) => running[i] ?? null);

  // Side sessions sit under the session that started them.
  const ordered: Array<{ session: AgentSession; child: boolean }> = [];
  for (const session of baryon.sessions.filter((s) => !s.parentId || !baryon.sessions.some((p) => p.id === s.parentId))) {
    ordered.push({ session, child: false });
    for (const child of baryon.sessions.filter((s) => s.parentId === session.id)) ordered.push({ session: child, child: true });
  }

  const d = baryon.defaults;

  return (
    <>
      <header className="flex min-h-11 shrink-0 items-center gap-2 border-b border-line px-3 pl-5">
        <BaryonGlyph className="text-ink-2" />
        <h1 className="flex-1 text-[13px] font-semibold">Baryon sessions</h1>
        <Link href="/" className="inline-flex h-7 items-center rounded-md bg-ink px-2.5 text-xs font-semibold text-[#08090a] hover:bg-white">Send an issue</Link>
      </header>

      <div className="flex min-h-0 flex-1 flex-wrap overflow-auto">
        <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-5 px-5 pb-6 pt-[18px]">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {slots.map((session, index) =>
              session ? (
                <Link key={session.id} href={`/issues/${session.issueId}`} className="flex flex-col gap-1.5 rounded-[10px] border border-transparent bg-surface px-3.5 py-3 hover:border-line-strong">
                  <span className="flex items-center gap-2 text-xs text-faint">
                    <span className={cx("h-[7px] w-[7px] rounded-full", session.state === "working" && "animate-pulse-dot")} style={{ background: toneDot(SESSION_TONE[session.state]) }} />
                    Slot {index + 1} · {SESSION_LABEL[session.state].toLowerCase()}
                  </span>
                  <span className="truncate font-medium text-ink">{session.issueId} {session.issueTitle}</span>
                  <span className="text-xs text-faint">
                    {session.steps.filter((s) => s.state === "done").length} of {session.steps.length} steps · {session.startedAt ? formatRelative(session.startedAt) : "—"}
                  </span>
                </Link>
              ) : (
                <div key={index} className="flex flex-col gap-1.5 rounded-[10px] border bg-surface border-transparent px-3.5 py-3">
                  <span className="flex items-center gap-2 text-xs text-faint">
                    <span className="h-[7px] w-[7px] rounded-full border-[1.5px] border-[#4a4d54]" />
                    Slot {index + 1} · free
                  </span>
                  <span className="truncate font-medium text-ink">{queued[0] ? `Next: ${queued[0].issueId} ${queued[0].issueTitle}` : "Nothing queued"}</span>
                  <span className="text-xs text-faint">{queued[0] ? "Starts when a slot frees" : "Send an issue to Baryon to start one"}</span>
                </div>
              )
            )}
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-transparent">
            <table className="w-full min-w-[760px] border-collapse">
              <thead>
                <tr className="h-[34px] text-left text-xs text-faint">
                  {["Issue", "State", "Mode", "Model", "Branch", "Updated"].map((h, i) => (
                    <th key={h} scope="col" className={cx("border-b border-transparent px-2.5 font-medium", i === 0 && "pl-3.5", i === 5 && "pr-3.5 text-right")}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ordered.map(({ session, child }) => (
                  <tr key={session.id} className="h-[42px] border-b border-line-soft last:border-b-0">
                    <td className={cx("whitespace-nowrap px-2.5", child ? "pl-[30px]" : "pl-3.5")}>
                      <Link href={`/issues/${session.issueId}`} className="text-ink hover:underline">
                        <span className="mr-2 text-faint">{child ? "↳ " : ""}{session.issueId}</span>
                        {session.issueTitle}
                      </Link>
                    </td>
                    <td className="px-2.5"><Pill tone={SESSION_TONE[session.state]}>{SESSION_LABEL[session.state]}</Pill></td>
                    <td className="px-2.5 text-muted">{MODE_LABEL[session.mode]}</td>
                    <td className="whitespace-nowrap px-2.5 text-muted">{modelLabel(session)}</td>
                    <td className="whitespace-nowrap px-2.5 font-mono text-xs text-muted">{session.branch ?? "—"}</td>
                    <td className="whitespace-nowrap px-2.5 pr-3.5 text-right text-faint">{formatRelative(session.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside aria-label="Baryon connection" className="flex max-w-full flex-[1_1_290px] flex-col gap-[18px] border-l border-line px-[18px] pb-6 pt-[18px]">
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center gap-2 font-medium text-ink-2">
              <span className={cx("h-[7px] w-[7px] rounded-full", baryon.connected ? "bg-ok" : "bg-danger")} />
              {baryon.connected ? "Connected to Baryon" : "Baryon isn’t connected"}
            </span>
            {/* TODO(builder): real socket path and status (spec §5). */}
            <span className="font-mono text-xs text-faint">this Mac · muon.sock (placeholder)</span>
          </div>

          <div className="flex flex-col gap-2.5">
            <h2 className="text-xs font-medium text-faint">Providers</h2>
            {baryon.providers.map((p) => (
              <div key={p.provider} className="flex flex-col gap-1.5">
                <span className="flex justify-between text-ink-2">
                  <span>{PROVIDER_LABEL[p.provider]}</span>
                  <span className="text-xs text-faint">{p.label}</span>
                </span>
                <span className="h-1 overflow-hidden rounded bg-overlay"><span className="block h-full bg-ink-2" style={{ width: `${p.percent}%` }} /></span>
              </div>
            ))}
          </div>

          <div className="flex flex-col">
            <h2 className="mb-1.5 text-xs font-medium text-faint">Defaults for issues you send</h2>
            {[
              ["Mode", MODE_LABEL[d.mode]],
              ["Model", d.model === "auto" ? "Auto" : d.model],
              ["Where", d.where === "own_branch" ? "Own branch" : "This folder"],
              ["Second opinion", d.secondOpinion ? "On" : "Off"],
              ["When done", d.openPullRequest ? "Open a PR" : "Leave on the branch"],
            ].map(([k, v]) => (
              <div key={k} className="flex min-h-[30px] items-center gap-2.5">
                <span className="flex-1 text-muted">{k}</span>
                <span className="text-ink-2">{v}</span>
              </div>
            ))}
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-[10px] border border-transparent p-3">
            <input
              type="checkbox"
              checked={d.autoPickup}
              onChange={(event) => baryonActions.setDefaults({ autoPickup: event.target.checked })}
              className="mt-0.5 h-3.5 w-3.5 accent-ink"
            />
            <span className="flex flex-col gap-1">
              <span className="font-medium text-ink-2">Pick up labelled issues</span>
              <span className="text-xs leading-snug text-faint">Todo issues labelled “baryon” go to the next free slot with these defaults.</span>
            </span>
          </label>
        </aside>
      </div>
    </>
  );
}
