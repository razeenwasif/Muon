import type { SVGProps } from "react";
import { PRIORITY, STATUS, type Priority, type Status } from "@/lib/vector-domain";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

// Stroke icons on a 16px grid. They inherit currentColor, so color them with
// a text-* class on the icon or its parent.
function Stroke({ size = 16, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const SearchIcon = (p: IconProps) => <Stroke {...p}><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></Stroke>;
export const ComposeIcon = (p: IconProps) => <Stroke {...p}><path d="M8 2.5H4A1.5 1.5 0 0 0 2.5 4v8A1.5 1.5 0 0 0 4 13.5h8a1.5 1.5 0 0 0 1.5-1.5V8" /><path d="M11.5 2.5l2 2L8 10H6V8z" /></Stroke>;
export const InboxIcon = (p: IconProps) => <Stroke {...p}><path d="M2.5 9.5h3l1 1.5h3l1-1.5h3" /><path d="M4 3h8l1.5 6.5V12a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V9.5z" /></Stroke>;
export const TargetIcon = (p: IconProps) => <Stroke {...p}><circle cx="8" cy="8" r="5.5" /><circle cx="8" cy="8" r="2" /></Stroke>;
export const IssuesIcon = (p: IconProps) => <Stroke {...p}><circle cx="8" cy="8" r="5.5" /><path d="M8 5v3l2 1.4" /></Stroke>;
export const BoardIcon = (p: IconProps) => <Stroke {...p}><rect x="2" y="2.5" width="3.5" height="11" rx="1" /><rect x="6.25" y="2.5" width="3.5" height="8" rx="1" /><rect x="10.5" y="2.5" width="3.5" height="5.5" rx="1" /></Stroke>;
export const ListIcon = (p: IconProps) => <Stroke {...p}><path d="M2.5 4h11M2.5 8h11M2.5 12h11" /></Stroke>;
export const PlanIcon = (p: IconProps) => <Stroke {...p}><circle cx="3.5" cy="4" r="1.5" /><circle cx="3.5" cy="12" r="1.5" /><circle cx="12.5" cy="8" r="1.5" /><path d="M5 4h2a2 2 0 0 1 2 2v0.5M5 12h2a2 2 0 0 0 2-2V9.5M9 8h2" /></Stroke>;
export const PullRequestIcon = (p: IconProps) => <Stroke {...p}><circle cx="4.5" cy="3.5" r="1.5" /><circle cx="4.5" cy="12.5" r="1.5" /><circle cx="11.5" cy="12.5" r="1.5" /><path d="M4.5 5v6M11.5 11V6.5a2 2 0 0 0-2-2H8" /><path d="M9.5 3L8 4.5 9.5 6" /></Stroke>;
export const RunIcon = (p: IconProps) => <Stroke {...p}><circle cx="8" cy="8" r="5.5" /><path d="M6.8 5.8l3.2 2.2-3.2 2.2z" /></Stroke>;
export const BranchIcon = (p: IconProps) => <Stroke {...p}><circle cx="4.5" cy="3.5" r="1.5" /><circle cx="4.5" cy="12.5" r="1.5" /><circle cx="11.5" cy="5" r="1.5" /><path d="M4.5 5v6M11.5 6.5c0 2.5-3 2.5-7 4.5" /></Stroke>;
export const CalendarIcon = (p: IconProps) => <Stroke {...p}><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></Stroke>;
export const FilterIcon = (p: IconProps) => <Stroke {...p}><path d="M2.5 4h11M4.5 8h7M6.5 12h3" /></Stroke>;
export const DisplayIcon = (p: IconProps) => <Stroke {...p}><path d="M2.5 5h7M12.5 5h1M2.5 11h1M6.5 11h7" /><circle cx="11" cy="5" r="1.5" /><circle cx="5" cy="11" r="1.5" /></Stroke>;
export const PlusIcon = (p: IconProps) => <Stroke {...p}><path d="M8 3v10M3 8h10" /></Stroke>;
export const CloseIcon = (p: IconProps) => <Stroke {...p}><path d="M4 4l8 8M12 4l-8 8" /></Stroke>;
export const ChevronDownIcon = (p: IconProps) => <Stroke {...p}><path d="M4 6l4 4 4-4" /></Stroke>;
export const ChevronRightIcon = (p: IconProps) => <Stroke {...p}><path d="M6 4l4 4-4 4" /></Stroke>;
export const ChevronUpIcon = (p: IconProps) => <Stroke {...p}><path d="M4 10l4-4 4 4" /></Stroke>;
export const HelpIcon = (p: IconProps) => <Stroke {...p}><circle cx="8" cy="8" r="5.5" /><path d="M6.5 6.3a1.6 1.6 0 1 1 2.2 1.5c-.5.2-.7.6-.7 1v.4" /><path d="M8 11h.01" /></Stroke>;
export const BellIcon = (p: IconProps) => <Stroke {...p}><path d="M4 11V7a4 4 0 0 1 8 0v4l1 1.5H3z" /><path d="M6.5 14h3" /></Stroke>;
export const StarIcon = (p: IconProps) => <Stroke {...p}><path d="M8 2.2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.4l-3.6 1.9.7-4L2.2 6.5l4-.6z" /></Stroke>;
export const MoreIcon = ({ size = 16, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" {...rest}>
    <circle cx="3.5" cy="8" r="1.2" /><circle cx="8" cy="8" r="1.2" /><circle cx="12.5" cy="8" r="1.2" />
  </svg>
);
export const ExternalIcon = (p: IconProps) => <Stroke {...p}><path d="M9 3h4v4M13 3L7.5 8.5M11 9.5V13H3V5h3.5" /></Stroke>;
export const TrashIcon = (p: IconProps) => <Stroke {...p}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" /></Stroke>;
export const PencilIcon = (p: IconProps) => <Stroke {...p}><path d="M10.5 2.5l3 3L6 13H3v-3z" /></Stroke>;
export const LinkIcon = (p: IconProps) => <Stroke {...p}><path d="M6.5 9.5l3-3M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1" /></Stroke>;
export const DownloadIcon = (p: IconProps) => <Stroke {...p}><path d="M8 2.5v8M5 7.5l3 3 3-3M3 13.5h10" /></Stroke>;
export const ChartIcon = (p: IconProps) => <Stroke {...p}><path d="M3 13V8M8 13V3M13 13V6" /></Stroke>;
export const LayersIcon = (p: IconProps) => <Stroke {...p}><path d="M8 2.5l5.5 3L8 8.5l-5.5-3z" /><path d="M2.5 8.5L8 11.5l5.5-3" /><path d="M2.5 11L8 14l5.5-3" /></Stroke>;
export const BoxIcon = (p: IconProps) => <Stroke {...p}><path d="M8 2l5.5 3v6L8 14l-5.5-3V5z" /><path d="M2.5 5L8 8l5.5-3M8 8v6" /></Stroke>;
export const BookmarkIcon = (p: IconProps) => <Stroke {...p}><path d="M4 2.5h8v11l-4-2.5-4 2.5z" /></Stroke>;
export const ArrowRightIcon = (p: IconProps) => <Stroke {...p}><path d="M3 8h10M9 4l4 4-4 4" /></Stroke>;
export const UserIcon = (p: IconProps) => <Stroke {...p}><circle cx="8" cy="5.5" r="2.5" /><path d="M3 13.5c.9-2.3 2.8-3.5 5-3.5s4.1 1.2 5 3.5" /></Stroke>;
export const TagIcon = (p: IconProps) => <Stroke {...p}><path d="M2.5 3.5h5.5l5.5 5.5-4.5 4.5L3.5 8V3.5z" /><circle cx="5.5" cy="6" r=".8" /></Stroke>;
export const PaperclipIcon = (p: IconProps) => <Stroke {...p}><path d="M13 7.5l-5.2 5.2a3 3 0 0 1-4.3-4.3L9 3a2 2 0 0 1 2.8 2.8L6.5 11a1 1 0 0 1-1.4-1.4L10 4.7" /></Stroke>;
export const LogoutIcon = (p: IconProps) => <Stroke {...p}><path d="M6 13.5H3.5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1H6M10.5 11l3-3-3-3M13.5 8H6" /></Stroke>;
export const CheckIcon = (p: IconProps) => <Stroke {...p}><path d="M3.5 8.5l3 3 6-7" /></Stroke>;

export function StopIcon({ size = 10 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden="true">
      <rect x="1" y="1" width="8" height="8" rx="1.5" fill="currentColor" />
    </svg>
  );
}

// Baryon: three quarks in a ring.
export function BaryonGlyph({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="8" cy="5.6" r="1.3" fill="currentColor" />
      <circle cx="5.9" cy="9.4" r="1.3" fill="currentColor" />
      <circle cx="10.1" cy="9.4" r="1.3" fill="currentColor" />
    </svg>
  );
}

// Muon's mark (concept G, "Speed"): a particle with streaks trailing behind.
// `tile` draws it on the black rounded square used for the app icon.
export function MuonMark({ size = 20, tile = false }: { size?: number; tile?: boolean }) {
  const cut = tile ? "#000000" : "#08090a";
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Muon">
      {tile && (
        <>
          <rect width="100" height="100" rx="23" fill="#000000" />
          <rect x="0.5" y="0.5" width="99" height="99" rx="22.5" fill="none" stroke="#2a2c31" />
        </>
      )}
      <g transform={tile ? undefined : "translate(-6 -2) scale(1.14)"}>
        <circle cx="56" cy="44" r="27" fill="#f7f8f8" />
        <path d="M28.35 51.85L36.84 43.36M35.5 64.5L43.98 56.02M48.15 71.65L56.64 63.16" stroke={cut} strokeWidth="5.5" strokeLinecap="round" />
        <path d="M9.97 70.23L25.52 54.68M11.45 88.55L32.67 67.33M32.6 87.2L45.32 74.48" stroke="#f7f8f8" strokeWidth="5.5" strokeLinecap="round" opacity="0.5" />
      </g>
    </svg>
  );
}

export function StatusIcon({ status, size = 14 }: { status: Status; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 14 14", fill: "none", "aria-hidden": true } as const;
  switch (status) {
    case STATUS.BACKLOG:
      return <svg {...common}><circle cx="7" cy="7" r="6" stroke="var(--color-status-backlog)" strokeWidth="1.5" strokeDasharray="1.6 1.9" /></svg>;
    case STATUS.TODO:
      return <svg {...common}><circle cx="7" cy="7" r="6" stroke="var(--color-status-todo)" strokeWidth="1.5" /></svg>;
    case STATUS.IN_PROGRESS:
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="6" stroke="var(--color-status-progress)" strokeWidth="1.5" />
          <path d="M7 3.5a3.5 3.5 0 0 1 0 7z" fill="var(--color-status-progress)" />
        </svg>
      );
    case STATUS.DONE:
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="7" fill="var(--color-status-done)" />
          <path d="M4.3 7.2l1.8 1.8 3.6-3.8" stroke="#08090a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case STATUS.CANCELED:
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="7" fill="var(--color-status-canceled)" />
          <path d="M5 5l4 4M9 5l-4 4" stroke="#08090a" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}

export function PriorityIcon({ priority, size = 16 }: { priority: Priority; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 16 16", "aria-hidden": true } as const;
  if (priority === PRIORITY.URGENT) {
    return (
      <svg {...common} fill="none">
        <rect x="1" y="1" width="14" height="14" rx="3.5" fill="var(--color-urgent)" />
        <path d="M8 4.2v4.6" stroke="#08090a" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="8" cy="11.4" r="1" fill="#08090a" />
      </svg>
    );
  }
  if (priority === PRIORITY.NO_PRIORITY) {
    return (
      <svg {...common}>
        {[1.5, 6.5, 11.5].map((x) => (
          <rect key={x} x={x} y="7.25" width="3" height="1.5" rx=".75" fill="var(--color-ghost)" />
        ))}
      </svg>
    );
  }
  const level = priority === PRIORITY.HIGH ? 3 : priority === PRIORITY.MEDIUM ? 2 : 1;
  const bars = [
    { x: 1.5, y: 9, h: 5 },
    { x: 6.5, y: 6, h: 8 },
    { x: 11.5, y: 2.5, h: 11.5 },
  ];
  return (
    <svg {...common}>
      {bars.map((bar, index) => (
        <rect key={bar.x} x={bar.x} y={bar.y} width="3" height={bar.h} rx="1" fill={index < level ? "#c8ccd2" : "#3a3c42"} />
      ))}
    </svg>
  );
}
