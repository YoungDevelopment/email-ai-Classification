import type { Role, TicketStatus, User } from "./types";

export const ROLES: Role[] = ["Admin", "Agent", "Compliance", "Operations"];

export const USERS: User[] = [
  { id: "u-admin", name: "Avery Admin", role: "Admin" },
  { id: "u-agent", name: "Sam Agent", role: "Agent" },
  { id: "u-compliance", name: "Riley Compliance", role: "Compliance" },
  { id: "u-operations", name: "Jordan Operations", role: "Operations" },
];

export const TICKET_STATUSES: TicketStatus[] = [
  "New",
  "In Review",
  "Action Pending",
  "Done",
];

export const STATUS_STYLES: Record<TicketStatus, string> = {
  New: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  "In Review": "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  "Action Pending": "bg-purple-500/15 text-purple-600 dark:text-purple-400",
  Done: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
};

export const FILE_STATUS_STYLES: Record<string, string> = {
  Queued: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  Processing: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  Completed: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  Canceled: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  Error: "bg-red-500/15 text-red-600 dark:text-red-400",
  queued: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  processing: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  completed: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  canceled: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  error: "bg-red-500/15 text-red-600 dark:text-red-400",
};

export const ENGINE_STYLES: Record<string, string> = {
  keyword: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
  ai: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
  none: "bg-slate-500/15 text-slate-500 dark:text-slate-400",
};

export const ENGINE_LABELS: Record<string, string> = {
  keyword: "Keyword",
  ai: "AI",
  none: "Unclassified",
};

export const CLASSIFICATION_PALETTE = [
  "#ef4444",
  "#f59e0b",
  "#8b5cf6",
  "#10b981",
  "#3b82f6",
  "#ec4899",
  "#14b8a6",
];

export type NavItem = {
  href: string;
  label: string;
  roles: Role[];
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", roles: ["Admin", "Agent", "Compliance", "Operations"] },
  { href: "/tickets", label: "Tickets", roles: ["Admin", "Agent", "Compliance", "Operations"] },
  { href: "/compliance", label: "Compliance Queue", roles: ["Admin", "Compliance"] },
  { href: "/operations", label: "Operations Queue", roles: ["Admin", "Operations"] },
  { href: "/config/inboxes", label: "Inboxes & Templates", roles: ["Admin"] },
  { href: "/config/classifications", label: "Classifications", roles: ["Admin"] },
  { href: "/config/actions", label: "Integrations", roles: ["Admin"] },
];
