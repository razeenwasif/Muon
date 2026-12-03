"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BaryonGlyph, BranchIcon, ChevronDownIcon, CloseIcon } from "@/app/_components/icons";
import { IconButton, Menu, Modal, buttonClass, cx } from "@/app/_components/ui";
import { useWorkspace } from "@/app/_components/workspace-provider";
import { baryonActions, linkForIssue, runningSessions, useBaryon } from "@/app/_data/baryon-store";
import { MODE_DESCRIPTION, MODE_LABEL, type SessionMode } from "@/lib/baryon-types";
import type { Issue } from "@/lib/vector-domain";

const MODELS = [
  { value: "auto", label: "Auto" },
  { value: "claude:Opus 5.5", label: "Claude Code · Opus 5.5" },
  { value: "claude:Sonnet 5.5", label: "Claude Code · Sonnet 5.5" },
  { value: "codex:gpt-6.1-sol", label: "Codex · gpt-6.1-sol" },
  { value: "antigravity:Gemini", label: "Antigravity · Gemini" },
];

const branchFor = (issue: Issue) =>
  `${issue.id.toLowerCase()}-${issue.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24).replace(/-$/, "")}`;

export function SendToBaryonModal({ issue, onClose }: { issue: Issue; onClose: () => void }) {
  const router = useRouter();
  const { auth } = useWorkspace();
  const baryon = useBaryon();
  const defaults = baryon.defaults;
  const link = linkForIssue(baryon, issue.id);
  const busy = runningSessions(baryon).length;

  const [brief, setBrief] = useState(
    [issue.title, issue.description].filter(Boolean).join("\n\n")
  );
  const [mode, setMode] = useState<SessionMode>(defaults.mode);
  const [model, setModel] = useState(defaults.model);
  const [where, setWhere] = useState(defaults.where);
  const [after, setAfter] = useState({
    pr: defaults.openPullRequest,
    secondOpinion: defaults.secondOpinion,
    review: true,
    merge: false,
  });

  const send = () => {
    baryonActions.sendToBaryon({
      issueId: issue.id,
      issueTitle: issue.title,
      brief,
      mode,
      model,
      where,
      supervisor: auth.currentUser?.name ?? "you",
    });
    onClose();
    router.push(`/issues/${issue.id}`);
  };

  const afterRows: Array<{ key: keyof typeof after; label: string; note: string }> = [
    { key: "pr", label: "Push the branch and open a pull request on Neutrino", note: "ntr pr create" },
    { key: "secondOpinion", label: "Ask for a second opinion before the pull request", note: "another provider reviews" },
    { key: "review", label: "Move the issue to In Review", note: "" },
    { key: "merge", label: "Merge when checks pass and I approve", note: "signed on your Mac or iPhone" },
  ];

  return (
    <Modal label={`Send ${issue.id} to Baryon`} onClose={onClose} width={720} top={56} allowOverflow>
      <form
        className="flex flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            send();
          }
        }}
      >
        <div className="flex items-center gap-2.5 border-b border-line px-3.5 py-3 pl-[18px]">
          <BaryonGlyph size={18} />
          <span className="font-semibold">Send to Baryon</span>
          <span className="min-w-0 flex-1 truncate text-faint">{issue.id} · {issue.title}</span>
          <IconButton label="Close" onClick={onClose}><CloseIcon size={14} /></IconButton>
        </div>

        <div className="flex flex-col gap-[18px] overflow-y-auto px-[18px] py-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="brief" className="text-xs font-medium text-faint">Brief, made from the issue. Edit it before sending</label>
            <textarea
              id="brief"
              autoFocus
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              className="min-h-[92px] resize-y rounded-lg border border-transparent bg-panel px-3 py-2.5 text-[13px] leading-relaxed text-soft focus:border-line-strong focus:outline-none"
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-xs font-medium text-faint">How much it may do without asking</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(Object.keys(MODE_LABEL) as SessionMode[]).map((key) => (
                <label
                  key={key}
                  className={cx(
                    "flex cursor-pointer flex-col gap-1.5 rounded-lg border px-3 py-2.5",
                    mode === key ? "border-transparent bg-overlay" : "border-transparent bg-panel hover:bg-hover"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <input type="radio" name="mode" checked={mode === key} onChange={() => setMode(key)} className="accent-ink" />
                    <span className="font-medium text-ink">{MODE_LABEL[key]}</span>
                  </span>
                  <span className="text-xs leading-snug text-faint">{MODE_DESCRIPTION[key]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-faint">Where</span>
              <Menu
                label="Where Baryon works"
                value={where}
                onSelect={(next) => setWhere(next)}
                triggerClassName="h-[34px] w-full border border-transparent bg-panel px-2.5 text-[13px] text-ink-2"
                options={[
                  { value: "own_branch", label: "Own branch from main", icon: <BranchIcon size={14} /> },
                  { value: "this_folder", label: "This folder (no new branch)" },
                ]}
              >
                <BranchIcon size={14} className="text-muted" />
                <span className="flex-1 truncate">{where === "own_branch" ? "Own branch from main" : "This folder"}</span>
                <span className="text-xs text-faint">{link?.repo ?? "mini:muon"}</span>
              </Menu>
              <span className="font-mono text-xs text-faint">
                {where === "own_branch" ? `${branchFor(issue)} · a separate checkout` : "works in the folder's current branch"}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-faint">Model</span>
              <Menu
                label="Model"
                value={model}
                onSelect={(next) => setModel(next)}
                triggerClassName="h-[34px] w-full border border-transparent bg-panel px-2.5 text-[13px] text-ink-2"
                options={MODELS}
              >
                <span className="flex-1 truncate">{MODELS.find((m) => m.value === model)?.label}</span>
                {model === "auto" && <span className="text-xs text-faint">Baryon picks</span>}
                <ChevronDownIcon size={12} className="text-faint" />
              </Menu>
              <span className="text-xs text-faint">{baryon.providers[0]?.label ? `Claude ${baryon.providers[0].label}` : ""}</span>
            </div>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-xs font-medium text-faint">When it’s done</legend>
            {afterRows.map((row) => (
              <label key={row.key} className="flex cursor-pointer items-center gap-2.5 text-soft">
                <input
                  type="checkbox"
                  checked={after[row.key]}
                  onChange={(event) => setAfter((prev) => ({ ...prev, [row.key]: event.target.checked }))}
                  className="h-3.5 w-3.5 accent-ink"
                />
                <span className="flex-1">{row.label}</span>
                <span className="text-xs text-faint">{row.note}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-line px-3.5 py-3 pl-[18px]">
          <span className="flex flex-1 items-center gap-2 text-xs text-faint">
            <span className="flex gap-[3px]">
              {[0, 1, 2].map((slot) => (
                <span key={slot} className={cx("h-2 w-2 rounded-[2px]", slot < busy ? "bg-info" : "border border-[#4a4d54]")} />
              ))}
            </span>
            {busy < 3
              ? `${busy} of 3 slots busy · it starts now${mode === "plan" ? " and posts a plan first" : ""}`
              : "All 3 slots busy · it queues and starts when one frees"}
          </span>
          <button type="button" onClick={onClose} className={buttonClass("ghost", "md")}>Cancel</button>
          <button type="submit" disabled={!brief.trim()} className={buttonClass("primary", "md")}>
            Send to Baryon <span className="text-[11px] text-[#4a4d54]">⌘↵</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
