"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { BaryonGlyph, CheckIcon, SearchIcon } from "@/app/_components/icons";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

// ---------------------------------------------------------------------------
// Avatars

const AVATAR_COLORS = ["#8f6fd8", "#3fa3d4", "#d9844a", "#4cb782", "#d96fa8", "#c9b44a"];

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "·";
}

export function colorFor(key: string) {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function Avatar({ name, size = 18, title }: { name: string; size?: number; title?: string }) {
  return (
    <span
      title={title ?? name}
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-[#08090a]"
      style={{ width: size, height: size, background: colorFor(name), fontSize: Math.max(7, Math.round(size * 0.42)) }}
    >
      {initialsOf(name)}
    </span>
  );
}

export function UnassignedAvatar({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" role="img" aria-label="Unassigned">
      <circle cx="9" cy="9" r="8" stroke="#4a4d54" strokeWidth="1.2" strokeDasharray="2 2" />
      <circle cx="9" cy="7.5" r="2.3" stroke="#6b6f76" strokeWidth="1.2" />
      <path d="M5 13.4c.8-1.6 2.3-2.4 4-2.4s3.2.8 4 2.4" stroke="#6b6f76" strokeWidth="1.2" />
    </svg>
  );
}

// Baryon shows as an assignee next to people.
export function BaryonAvatar({ size = 18 }: { size?: number }) {
  return (
    <span
      title="Baryon"
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-ink-2 text-[#08090a]"
      style={{ width: size, height: size }}
    >
      <BaryonGlyph size={Math.round(size * 0.78)} />
    </span>
  );
}

export function ProjectTile({ projectId, size = 16 }: { projectId: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded font-bold text-[#08090a]"
      style={{ width: size, height: size, background: colorForProject(projectId), fontSize: Math.round(size * 0.56) }}
    >
      {projectId[0]}
    </span>
  );
}

const PROJECT_COLORS: Record<string, string> = { MUO: "#5e6ad2", VEC: "#5e6ad2", KATA: "#4cb782", ONYX: "#f2994a" };
export const colorForProject = (id: string) => PROJECT_COLORS[id] ?? colorFor(id);

// ---------------------------------------------------------------------------
// Buttons

type ButtonVariant = "primary" | "accent" | "outline" | "ghost" | "danger" | "warn";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-ink text-[#08090a] font-semibold hover:bg-white",
  accent: "bg-accent text-accent-ink font-medium hover:brightness-110",
  outline: "bg-overlay text-soft font-medium hover:bg-[#23252a] hover:text-ink",
  ghost: "bg-transparent text-muted font-medium hover:bg-hover hover:text-ink",
  danger: "bg-danger-soft text-danger-ink font-medium hover:brightness-125",
  warn: "bg-warn text-[#08090a] font-semibold hover:brightness-105",
};

export function buttonClass(variant: ButtonVariant = "outline", size: "sm" | "md" = "sm") {
  return cx(
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-40",
    size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
    BUTTON_VARIANTS[variant]
  );
}

export function Button({
  variant = "outline",
  size = "sm",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "sm" | "md" }) {
  return <button type="button" className={cx(buttonClass(variant, size), className)} {...rest} />;
}

export function IconButton({
  label,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-40",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <span className="kbd">{children}</span>;
}

// ---------------------------------------------------------------------------
// Chips and pills

export function Chip({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cx(
        "inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full bg-overlay px-2 text-xs text-muted",
        className
      )}
    >
      {children}
    </span>
  );
}

export function Dot({ color, pulse, className }: { color: string; pulse?: boolean; className?: string }) {
  return (
    <span
      className={cx("inline-block h-[7px] w-[7px] shrink-0 rounded-full", pulse && "animate-pulse-dot", className)}
      style={{ background: color }}
    />
  );
}

export type Tone = "info" | "warn" | "ok" | "danger" | "violet" | "neutral";

const TONES: Record<Tone, { bg: string; fg: string; dot: string }> = {
  info: { bg: "bg-info-soft", fg: "text-info-ink", dot: "var(--color-info)" },
  warn: { bg: "bg-warn-soft", fg: "text-warn-ink", dot: "var(--color-warn)" },
  ok: { bg: "bg-ok-soft", fg: "text-ok-ink", dot: "var(--color-ok)" },
  danger: { bg: "bg-danger-soft", fg: "text-danger-ink", dot: "var(--color-danger)" },
  violet: { bg: "bg-violet-soft", fg: "text-violet-ink", dot: "var(--color-violet)" },
  neutral: { bg: "bg-raised", fg: "text-muted", dot: "var(--color-ghost)" },
};

export const toneDot = (tone: Tone) => TONES[tone].dot;

export function Pill({ tone, children, dot, pulse }: { tone: Tone; children: ReactNode; dot?: boolean; pulse?: boolean }) {
  const t = TONES[tone];
  return (
    <span className={cx("inline-flex h-[22px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-xs font-medium", t.bg, t.fg)}>
      {dot && <Dot color={t.dot} pulse={pulse} />}
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Tabs (route links)

export function TabLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cx(
        "-mb-px border-b-2 px-2.5 py-2 text-[13px] transition-colors",
        active ? "border-ink font-medium text-ink" : "border-transparent text-faint hover:text-soft"
      )}
    >
      {children}
    </Link>
  );
}

export function SegmentLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex h-6 items-center rounded-md border px-2.5 text-xs font-medium transition-colors",
        active ? "border-transparent bg-overlay text-ink" : "border-transparent text-muted hover:text-ink"
      )}
    >
      {children}
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Menu: a Linear-style popover picker used for status, priority, assignee,
// project and filters. Arrow keys move, Enter picks, Escape closes; key events
// stop here so the global shortcuts don't also fire.

export type MenuOption<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
  hint?: string;
};

export function Menu<T extends string>({
  options,
  value,
  onSelect,
  children,
  label,
  searchable,
  align = "left",
  triggerClassName,
  disabled,
}: {
  options: MenuOption<T>[];
  value?: T | null;
  onSelect: (value: T) => void;
  children: ReactNode;
  label: string;
  searchable?: boolean;
  align?: "left" | "right";
  triggerClassName?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const filtered = useMemo(
    () => options.filter((option) => option.label.toLowerCase().includes(query.trim().toLowerCase())),
    [options, query]
  );

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open && !searchable) listRef.current?.focus();
  }, [open, searchable]);

  const openMenu = () => {
    if (disabled) return;
    const selected = options.findIndex((option) => option.value === value);
    setActive(Math.max(0, selected));
    setQuery("");
    setOpen(true);
  };

  const pick = (option: MenuOption<T> | undefined) => {
    if (!option) return;
    onSelect(option.value);
    setOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();
      setActive((index) => Math.min(filtered.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      pick(filtered[active]);
    } else if (!searchable) {
      event.stopPropagation();
    }
  };

  return (
    <div ref={rootRef} className="relative inline-flex min-w-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className={cx(
          "inline-flex min-w-0 cursor-pointer items-center gap-2 rounded-md text-left transition-colors hover:bg-hover disabled:cursor-default disabled:hover:bg-transparent",
          triggerClassName
        )}
      >
        {children}
      </button>
      {open && (
        <div
          className={cx(
            "animate-pop absolute top-full z-50 mt-1 w-56 overflow-hidden rounded-lg border border-line-strong bg-raised shadow-2xl shadow-black/60",
            align === "right" ? "right-0" : "left-0"
          )}
          onKeyDown={onKeyDown}
        >
          {searchable && (
            <div className="flex items-center gap-2 border-b border-line px-2.5">
              <SearchIcon size={13} className="text-faint" />
              <input
                autoFocus
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                placeholder={`${label}…`}
                aria-controls={listId}
                className="h-8 w-full bg-transparent text-[13px] text-ink placeholder:text-ghost focus:outline-none"
              />
            </div>
          )}
          <div ref={listRef} id={listId} role="listbox" tabIndex={-1} aria-label={label} className="max-h-72 overflow-y-auto p-1 focus:outline-none">
            {filtered.length === 0 && <div className="px-2.5 py-2 text-xs text-faint">No matches</div>}
            {filtered.map((option, index) => (
              <div
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(option)}
                className={cx(
                  "flex h-8 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[13px]",
                  index === active ? "bg-overlay text-ink" : "text-soft"
                )}
              >
                {option.icon && <span className="flex w-4 shrink-0 justify-center">{option.icon}</span>}
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.value === value && <CheckIcon size={13} className="text-muted" />}
                {option.hint && <span className="kbd">{option.hint}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modal shell. Escape and a backdrop click close it.

export function Modal({
  label,
  onClose,
  children,
  width = 640,
  top = 120,
  allowOverflow = false,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
  top?: number;
  // Lets menus inside the dialog draw past its edges.
  allowOverflow?: boolean;
}) {
  return (
    <div
      className="animate-fade-in fixed inset-0 z-40 flex items-start justify-center bg-black/60 px-4"
      style={{ paddingTop: `min(${top}px, 12vh)` }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cx(
          "animate-rise flex max-h-[calc(100dvh-2rem)] w-full flex-col rounded-xl border border-line-strong bg-raised shadow-2xl shadow-black/70",
          allowOverflow ? "overflow-visible" : "overflow-hidden"
        )}
        style={{ maxWidth: width }}
      >
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page chrome

export function PageHeader({ children }: { children: ReactNode }) {
  return (
    <header className="flex min-h-11 shrink-0 flex-wrap items-center gap-2 border-b border-line px-3 py-1.5 pl-5">
      {children}
    </header>
  );
}

export function Crumbs({ items }: { items: Array<{ label: ReactNode; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2">
      {items.map((item, index) => (
        <span key={index} className="flex min-w-0 items-center gap-2">
          {index > 0 && (
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#6b6f76" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 4l4 4-4 4" />
            </svg>
          )}
          {item.href ? (
            <Link href={item.href} className="flex min-w-0 items-center gap-2 truncate text-muted hover:text-ink">
              {item.label}
            </Link>
          ) : (
            <span className="flex min-w-0 items-center gap-2 truncate text-ink">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex h-full min-h-60 flex-col items-center justify-center gap-1.5 p-8 text-center">
      <p className="text-sm font-medium text-soft">{title}</p>
      {children && <div className="text-xs text-faint">{children}</div>}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="flex h-7 items-center px-2 text-xs font-medium text-faint">{children}</h2>;
}

export function PlaceholderNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md border bg-surface border-line-strong px-3 py-2 text-xs text-faint">
      {children}
    </p>
  );
}
