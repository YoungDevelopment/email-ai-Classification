"use client";

import * as React from "react";
import { ArrowUpRight, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ENGINE_LABELS,
  ENGINE_STYLES,
  FILE_STATUS_STYLES,
  STATUS_STYLES,
} from "@/lib/shared";
import type { EngineType, SyncJobStatus, TicketStatus } from "@/lib/types";

interface Segment {
  name: string;
  color: string;
  count: number;
  onClick?: () => void;
  isActive?: boolean;
}

type StatAccent = "green" | "light" | "gold" | "blue" | "coral";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <h1 className="text-balance text-[30px] font-semibold leading-[1.08] text-foreground sm:text-[36px]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-6 text-muted-foreground sm:text-[15px]">
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <Badge className={STATUS_STYLES[status]}>{status}</Badge>;
}

export function FileStatusBadge({ status }: { status: SyncJobStatus | string }) {
  return <Badge className={FILE_STATUS_STYLES[status]}>{status}</Badge>;
}

export function EngineBadge({ engine }: { engine: EngineType }) {
  return <Badge className={ENGINE_STYLES[engine]}>{ENGINE_LABELS[engine]}</Badge>;
}

export function ClassificationBadge({
  name,
  color,
}: {
  name: string | null;
  color: string | null;
}) {
  if (!name) {
    return <Badge className="bg-slate-500/15 text-slate-500">Unclassified</Badge>;
  }
  return (
    <Badge style={{ backgroundColor: `${color}22`, color: color ?? undefined }}>
      <span className="size-2 rounded-full" style={{ backgroundColor: color ?? undefined }} />
      {name}
    </Badge>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accent = "light",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  accent?: StatAccent;
}) {
  const isColored = accent !== "light";
  const styles = {
    green:
      "border-blue-600 bg-blue-600 text-white shadow-md",
    light: "border-border/80 bg-card text-card-foreground shadow-sm",
    gold: "border-orange-500 bg-orange-500 text-white shadow-md",
    blue: "border-slate-800 bg-[#0f172a] text-white shadow-md",
    coral: "border-orange-500 bg-orange-500 text-white shadow-md",
  } satisfies Record<StatAccent, string>;

  return (
    <div
      className={cn(
        "animate-rise-in relative flex min-h-[136px] flex-col justify-between overflow-hidden rounded-[24px] border p-6 transition-transform duration-300 hover:-translate-y-1",
        styles[accent]
      )}
    >
      {isColored && (
        <>
          <div className="absolute -right-10 -top-10 size-32 rounded-full bg-white/10" />
          <div className="absolute -bottom-16 right-8 size-36 rounded-full border border-white/15" />
        </>
      )}
      <div className="relative flex items-start justify-between gap-3">
        <div className={cn("text-[13px] leading-5 font-medium", isColored ? "text-white/90" : "text-muted-foreground")}>
          {label}
        </div>
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full border",
            isColored ? "border-white/20 bg-white/15 text-white" : "border-border bg-white text-foreground"
          )}
        >
          <ArrowUpRight className="size-4" />
        </span>
      </div>
      <div className="relative text-[34px] font-bold leading-none sm:text-[38px]">{value}</div>
      {hint && (
        <div
          className={cn(
            "relative inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
            isColored ? "bg-white/20 text-white" : "bg-blue-600/10 text-blue-600"
          )}
        >
          <TrendingUp className="size-3" />
          {hint}
        </div>
      )}
    </div>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Donut({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((sum, s) => sum + s.count, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  if (total === 0) {
    return <div className="flex h-[170px] items-center justify-center text-xs text-muted-foreground">No data yet</div>;
  }

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="relative size-[156px] shrink-0">
        <svg width="156" height="156" viewBox="0 0 140 140" className="-rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--muted)" strokeWidth="16" />
          {segments.map((s, index) => {
            const fraction = s.count / total;
            const dash = fraction * circumference;
            const strokeOffset = -segments
              .slice(0, index)
              .reduce((sum, segment) => sum + (segment.count / total) * circumference, 0);
            return (
              <circle
                key={s.name}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={s.color}
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-700"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-[30px] font-semibold leading-none">{total}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">tickets</div>
          </div>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        {segments.map((s) => (
          <div key={s.name} className="flex items-center gap-2 text-xs">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="truncate text-foreground">{s.name}</span>
            <span className="shrink-0 text-muted-foreground">
              {s.count} ({Math.round((s.count / total) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Bars({ segments }: { segments: Segment[] }) {
  const max = Math.max(1, ...segments.map((s) => s.count));
  if (segments.every((s) => s.count === 0)) {
    return <div className="flex h-[140px] items-center justify-center text-xs text-muted-foreground">No data yet</div>;
  }
  return (
    <div className="flex flex-col gap-2">
      {segments.map((s) => (
        <div key={s.name} className="flex items-center gap-2 text-xs">
          <div className="w-28 shrink-0 truncate">{s.name}</div>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${(s.count / max) * 100}%`, backgroundColor: s.color }}
            />
          </div>
          <div className="w-8 text-right text-muted-foreground">{s.count}</div>
        </div>
      ))}
    </div>
  );
}

export function MiniBarChart({ segments, height = 168 }: { segments: Segment[]; height?: number }) {
  const max = Math.max(1, ...segments.map((s) => s.count));
  if (segments.every((s) => s.count === 0)) {
    return <div className="flex h-[168px] items-center justify-center text-xs text-muted-foreground">No data yet</div>;
  }
  return (
    <div className="flex items-end gap-3" style={{ minHeight: height }}>
      {segments.map((s, index) => {
        const pct = Math.max(10, (s.count / max) * 100);
        return (
          <div 
            key={`${s.name}-${index}`} 
            className={cn("flex min-w-0 flex-1 flex-col items-center gap-2", s.onClick && "cursor-pointer transition-transform hover:-translate-y-1")}
            onClick={s.onClick}
          >
            <div className={cn("flex h-[132px] w-full items-end rounded-sm", s.isActive ? "bg-muted/80 ring-1 ring-primary/30 shadow-sm" : "bg-muted/50")}>
              <div
                className={cn("relative w-full transition-all duration-700 rounded-b-sm rounded-t-sm", s.count === 0 && "diagonal-fill")}
                style={{
                  height: `${pct}%`,
                  backgroundColor: s.count === 0 ? undefined : s.color,
                }}
              >
                {s.count > 0 && (
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-medium text-foreground">
                    {s.count}
                  </div>
                )}
              </div>
            </div>
            <div className="max-w-full truncate text-[11px] text-muted-foreground">{s.name}</div>
          </div>
        );
      })}
    </div>
  );
}

export function GaugeChart({
  value,
  label,
  detail,
}: {
  value: number;
  label: string;
  detail?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const radius = 58;
  const circumference = Math.PI * radius;
  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative h-[132px] w-[190px]">
        <svg viewBox="0 0 160 100" className="h-full w-full overflow-visible">
          <path
            d="M 22 82 A 58 58 0 0 1 138 82"
            fill="none"
            stroke="var(--muted)"
            strokeLinecap="round"
            strokeWidth="16"
          />
          <path
            d="M 22 82 A 58 58 0 0 1 138 82"
            fill="none"
            stroke="var(--primary)"
            strokeDasharray={`${(pct / 100) * circumference} ${circumference}`}
            strokeLinecap="round"
            strokeWidth="16"
            className="transition-all duration-700"
          />
          <path
            d="M 120 82 A 42 42 0 0 1 138 82"
            fill="none"
            stroke="color-mix(in srgb, var(--primary) 20%, transparent)"
            strokeLinecap="round"
            strokeWidth="16"
          />
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <div className="text-[34px] font-semibold leading-none">{Math.round(pct)}%</div>
          <div className="mt-1 text-[12px] text-muted-foreground">{label}</div>
        </div>
      </div>
      {detail && <div className="mt-2 text-center text-[12px] text-muted-foreground">{detail}</div>}
    </div>
  );
}

export function StackedPill({ segments }: { segments: Segment[] }) {
  const total = Math.max(1, segments.reduce((sum, s) => sum + s.count, 0));
  return (
    <div className="space-y-3">
      <div className="flex h-4 overflow-hidden rounded-full bg-muted">
        {segments.map((s) => (
          <div
            key={s.name}
            className="transition-all duration-700"
            style={{
              width: `${(s.count / total) * 100}%`,
              backgroundColor: s.color,
            }}
          />
        ))}
      </div>
      <div className="flex flex-col gap-3 mt-4">
        {segments.map((s) => (
          <div key={s.name} className="flex items-center gap-3 text-[13px]">
            <span className="size-3 rounded-sm" style={{ backgroundColor: s.color }} />
            <span className="truncate">{s.name}</span>
            <span className="ml-auto font-medium">{s.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function formatDate(value: string | null): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function duration(start: string | null, end: string | null): string {
  if (!start) return "-";
  const startMs = new Date(start).getTime();
  const endMs = end ? new Date(end).getTime() : Date.now();
  const sec = Math.max(0, Math.round((endMs - startMs) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  return `${min}m ${sec % 60}s`;
}

export function cnTableRow(active: boolean) {
  return cn(
    "cursor-pointer border-b border-border/70 transition-all hover:bg-accent/70 hover:shadow-[inset_3px_0_0_var(--primary)]",
    active && "bg-accent/70"
  );
}
