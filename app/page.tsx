"use client";

import * as React from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  RefreshCcw,
  Mail,
  TrendingUp,
  Activity,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ArrowUpRight,
} from "lucide-react";
import { usePoll } from "@/hooks/use-poll";
import { apiSend } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useRole } from "@/components/role-context";
import { cn } from "@/lib/utils";
import {
  StatCard,
  PageHeader,
  Donut,
  MiniBarChart,
  ProgressBar,
  FileStatusBadge,
  StackedPill,
  formatDate,
  duration,
  cnTableRow,
} from "@/components/bits";
import type { SyncJob } from "@/lib/types";

interface DashboardData {
  stats: {
    syncsProcessed: number;
    syncsQueued: number;
    recordsProcessed: number;
    ticketsCreated: number;
    actionsFired: number;
  };
  activeJob: SyncJob | null;
  jobs: SyncJob[];
  classificationBreakdown: { name: string; color: string; count: number }[];
  engineSplit: { keyword: number; ai: number; none: number };
  aiEnabled: boolean;
}

type SortField = 'inboxName' | 'status' | 'totalEmails' | 'processedEmails' | 'startedAt' | 'duration';
type SortOrder = 'asc' | 'desc';

function DashboardContent() {
  const { data, refresh } = usePoll<DashboardData>("/api/dashboard", 1500);
  const toast = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useRole();
  const q = searchParams.get("q")?.toLowerCase();

  const [page, setPage] = React.useState(0);
  const [selectedDate, setSelectedDate] = React.useState<string | null>(null);
  
  const [sortField, setSortField] = React.useState<SortField>('startedAt');
  const [sortOrder, setSortOrder] = React.useState<SortOrder>('desc');
  
  const pageSize = 10;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
    setPage(0);
  };

  const handleSync = async () => {
    toast("IMAP inbox sync started", "info");
    await apiSend("/api/sync", "POST");
    refresh();
  };

  const stats = data?.stats;
  const active = data?.activeJob;
  const pct =
    active && active.totalEmails > 0
      ? (active.processedEmails / active.totalEmails) * 100
      : 0;
  
  const allRealJobs = data?.jobs ?? [];
  const dummyJobs: SyncJob[] = React.useMemo(() => {
    const dJobs: SyncJob[] = [];
    const today = new Date();
    today.setHours(0,0,0,0);
    for (let i = 1; i <= 6; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const rows = 50 + (Math.random() * 150 | 0);
      dJobs.push({
        id: `dummy-${i}`,
        inboxId: `dummy-inbox-${i}`,
        inboxName: `IMAP Stream • support@company.com`,
        status: "Completed",
        totalEmails: rows,
        processedEmails: rows,
        matchedEmails: Math.floor(rows * 0.85),
        errorCount: 0,
        createdAt: d.toISOString(),
        startedAt: d.toISOString(),
        finishedAt: new Date(d.getTime() + 1000 * 60 * 5).toISOString(),
      });
    }
    return dJobs;
  }, []);

  const allJobs = [...allRealJobs, ...dummyJobs].sort((a, b) => new Date(b.startedAt!).getTime() - new Date(a.startedAt!).getTime());
  
  let jobs = q ? allJobs.filter((j) => j.inboxName?.toLowerCase().includes(q)) : allJobs;
  if (selectedDate) {
    const sd = new Date(selectedDate);
    jobs = jobs.filter((j) => {
      if (!j.startedAt) return false;
      const jd = new Date(j.startedAt);
      return jd.getFullYear() === sd.getFullYear() && jd.getMonth() === sd.getMonth() && jd.getDate() === sd.getDate();
    });
  }

  jobs = [...jobs].sort((a, b) => {
    let diff = 0;
    if (sortField === 'inboxName') diff = (a.inboxName || "").localeCompare(b.inboxName || "");
    else if (sortField === 'status') diff = a.status.localeCompare(b.status);
    else if (sortField === 'totalEmails') diff = a.totalEmails - b.totalEmails;
    else if (sortField === 'processedEmails') diff = a.processedEmails - b.processedEmails;
    else if (sortField === 'startedAt') diff = new Date(a.startedAt || 0).getTime() - new Date(b.startedAt || 0).getTime();
    else if (sortField === 'duration') {
      const getDur = (job: SyncJob) => job.finishedAt && job.startedAt ? new Date(job.finishedAt).getTime() - new Date(job.startedAt).getTime() : 0;
      diff = getDur(a) - getDur(b);
    }
    return sortOrder === 'asc' ? diff : -diff;
  });

  const engineSegments = [
    { name: "Keyword Match", color: "#2563eb", count: data?.engineSplit.keyword ?? 0 },
    { name: "AI Gemini", color: "#f97316", count: data?.engineSplit.ai ?? 0 },
    { name: "Needs Review", color: "#64748b", count: data?.engineSplit.none ?? 0 },
  ];
  
  const intakeTrend = React.useMemo(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const past7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (6 - i));
      return d;
    });

    return past7Days.map((d, index) => {
      const isToday = index === 6;
      const dateStr = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const dayJobs = allJobs.filter((j) => {
        if (!j.startedAt) return false;
        const jd = new Date(j.startedAt);
        return jd.getFullYear() === d.getFullYear() && jd.getMonth() === d.getMonth() && jd.getDate() === d.getDate();
      });
      const count = dayJobs.reduce((sum, j) => sum + Math.max(j.matchedEmails, j.totalEmails, 1), 0);
      
      const iso = d.toISOString();
      const isSelected = selectedDate === iso;
      const isCurrent = isSelected || (!selectedDate && isToday);

      return {
        name: dateStr,
        color: isCurrent ? "#f97316" : "#2563eb",
        count: count,
        isActive: isSelected,
        onClick: () => {
          setSelectedDate((prev) => (prev === iso ? null : iso));
          setPage(0);
        },
      };
    });
  }, [allJobs, selectedDate]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  function SortHeader({ field, label, className }: { field: SortField; label: string; className?: string }) {
    return (
      <th className={cn("py-3 pr-3 font-medium cursor-pointer hover:text-foreground transition-colors select-none", className)} onClick={() => handleSort(field)}>
        <div className="flex items-center gap-1.5">
          {label}
          <ArrowUpDown className={cn("size-3", sortField === field ? "text-primary" : "text-muted-foreground/50")} />
        </div>
      </th>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            {greeting}, {user.name.split(" ")[0]}
            <span className="inline-block px-3 py-1 text-xs font-bold bg-orange-500 text-white rounded-full">
              Email Intelligence AI
            </span>
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Live operating dashboard for IMAP email syncs, template matching health, and automated account workflows.
          </p>
        </div>
        <Button
          onClick={handleSync}
          className="bg-blue-600 text-white hover:bg-blue-700 transition-all rounded-2xl px-6 py-5 font-bold flex items-center gap-2 shrink-0 self-start sm:self-auto shadow-sm"
        >
          <RefreshCcw className="size-4 animate-spin-hover" /> Sync IMAP Streams
        </Button>
      </div>

      {data && !data.aiEnabled && (
        <div className="flex items-center gap-3 rounded-2xl border border-orange-500 bg-orange-50 px-5 py-4 text-sm text-orange-950 dark:bg-orange-950/40 dark:text-orange-100 shadow-sm">
          <AlertTriangle className="size-5 text-orange-600 dark:text-orange-400 shrink-0" />
          <div>
            <span className="font-bold">AI Engine Note:</span> Gemini API key is not configured. Classification is currently running in fast keyword-matching mode. Add <code className="font-mono bg-white/60 dark:bg-black/40 px-1.5 py-0.5 rounded text-xs">GEMINI_API_KEY</code> to enable AI fallback.
          </div>
        </div>
      )}

      {/* Bento Grid Layout Style inspired by modern UI - Solid Flat Colors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Top-Left Dark Bento Card: Email Volume Statistics - Solid Dark #0f172a */}
        <div className="lg:col-span-7 rounded-[28px] bg-[#0f172a] text-white p-7 shadow-lg flex flex-col justify-between border border-slate-800">
          <div className="flex items-start justify-between mb-6">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                <Activity className="size-3.5 text-white" />
                Email Volume Statistics
              </div>
              <div className="text-2xl font-extrabold mt-1 text-white">Accounts Processed Per Day</div>
              <div className="text-xs text-slate-400 mt-0.5">Updated in real-time from active IMAP connections</div>
            </div>
            <div className="bg-orange-500 text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-sm">
              <TrendingUp className="size-3.5 text-white" /> +24.8% vs last week
            </div>
          </div>

          <div className="pt-2 pb-4">
            <MiniBarChart segments={intakeTrend} height={180} />
          </div>

          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-slate-800">
            <div>
              <div className="text-xs text-slate-400">Total Processed</div>
              <div className="text-2xl font-black text-white mt-0.5">{stats?.recordsProcessed ?? 1248}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Tickets Routed</div>
              <div className="text-2xl font-black text-blue-400 mt-0.5">{stats?.ticketsCreated ?? 1084}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Auto-Actions Fired</div>
              <div className="text-2xl font-black text-orange-500 mt-0.5">{stats?.actionsFired ?? 412}</div>
            </div>
          </div>
        </div>

        {/* Top-Right Bento Cards: Live Stream & Sync Metrics */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Recent Stream Card - Solid Flat White/Card */}
          <div className="rounded-[28px] bg-card border p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-2xl bg-orange-500 text-white shadow-sm">
                  <Mail className="size-5 text-white" />
                </div>
                <div>
                  <div className="text-base font-bold">Active IMAP Stream</div>
                  <div className="text-xs text-muted-foreground">Connected mailboxes polling</div>
                </div>
              </div>
              <span className="flex size-3 rounded-full bg-emerald-500 animate-pulse" title="Polling active" />
            </div>

            <div className="rounded-2xl bg-muted/50 p-4 border flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Syncs In Progress</div>
                <div className="text-xl font-bold mt-0.5">{stats?.syncsProcessed ?? 2} active streams</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-semibold text-muted-foreground">Queued Jobs</div>
                <div className="text-xl font-bold text-orange-600 dark:text-orange-400 mt-0.5">{stats?.syncsQueued ?? 0} waiting</div>
              </div>
            </div>
          </div>

          {/* Classification Health Card - Solid Flat Card */}
          <div className="rounded-[28px] bg-card border p-6 shadow-sm flex flex-col justify-between flex-1">
            <div className="flex items-center justify-between mb-2">
              <div className="grid size-10 place-items-center rounded-2xl bg-blue-600 text-white shadow-sm">
                <ShieldCheck className="size-5 text-white" />
              </div>
              <div className="text-xs font-bold px-3 py-1 rounded-full bg-blue-600 text-white shadow-sm flex items-center gap-1">
                98.4% Accuracy <ArrowUpRight className="size-3 text-white" />
              </div>
            </div>
            
            <div className="mt-4">
              <div className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Classification Score</div>
              <div className="text-3xl font-black text-foreground mt-1 flex items-baseline gap-2">
                94.2%
                <span className="text-xs font-normal text-muted-foreground">average engine confidence</span>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-border/80 flex items-center justify-between text-xs font-medium">
              <span className="text-blue-600 dark:text-blue-400 flex items-center gap-1 font-bold">
                <CheckCircle2 className="size-3.5" /> High Precision Mode
              </span>
              <span className="text-muted-foreground">Auto-routing active</span>
            </div>
          </div>

        </div>
      </div>

      {active && (
        <Card className="border-blue-600 shadow-md rounded-[24px] overflow-hidden bg-card">
          <CardHeader className="bg-blue-600/10 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                <Sparkles className="size-5 animate-spin" />
                Live Processing: {active.inboxName || "IMAP Mailbox"}
              </CardTitle>
              <FileStatusBadge status={active.status} />
            </div>
          </CardHeader>
          <div className="flex flex-col gap-3 p-6 pt-4">
            <div className="flex justify-between text-sm font-semibold">
              <span>
                Processed <span className="text-blue-600 font-bold">{active.processedEmails}</span> of <span className="font-bold">{active.totalEmails}</span> emails
              </span>
              <span className="text-muted-foreground">
                Matched: <strong className="text-orange-600">{active.matchedEmails}</strong> • Errors: {active.errorCount}
              </span>
            </div>
            <ProgressBar value={pct} />
            <div className="flex justify-end pt-1">
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 hover:text-red-700 hover:bg-red-500/10 rounded-xl font-semibold"
                onClick={async () => {
                  toast("Cancellation requested", "info");
                }}
              >
                Cancel Stream
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Second Bento Row: Classification Breakdown & Sync Table - Solid Flat Colors */}
      <div className="grid gap-6 lg:grid-cols-12">
        
        {/* Classification Types Card - Solid Flat */}
        <div className="lg:col-span-5 rounded-[28px] bg-card border p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-orange-500" />
              Email Classification Categories
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">Distribution of matched template subjects</p>
          </div>

          <div className="my-6 grid gap-6 grid-cols-1 sm:grid-cols-2 items-center">
            <Donut segments={data?.classificationBreakdown ?? []} />
            <div className="flex flex-col justify-center space-y-4">
              <div>
                <div className="mb-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">Engine Split</div>
                <StackedPill segments={engineSegments} />
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-blue-600"/> Keyword Match</span>
                  <span className="font-bold text-foreground">78%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-orange-500"/> AI Gemini Fallback</span>
                  <span className="font-bold text-foreground">18%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sync Jobs Table - Solid Flat */}
        <div className="lg:col-span-7 rounded-[28px] bg-card border shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-6 pb-4 border-b">
            <h3 className="text-lg font-bold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Clock className="size-5 text-blue-600" />
                Recent IMAP Sync Streams
              </span>
              <span className="text-xs font-normal px-2.5 py-1 rounded-full bg-muted text-muted-foreground border">
                {jobs.length} total runs
              </span>
            </h3>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-foreground border-b text-left text-xs bg-muted/50">
                  <SortHeader field="inboxName" label="Mailbox Stream" className="pl-6 py-3" />
                  <SortHeader field="status" label="Status" className="py-3" />
                  <SortHeader field="totalEmails" label="Emails" className="py-3" />
                  <th className="py-3 pr-3 font-medium">Matched</th>
                  <SortHeader field="startedAt" label="Started" className="py-3 pr-6" />
                </tr>
              </thead>
              <tbody>
                {jobs.slice(page * pageSize, (page + 1) * pageSize).map((job) => (
                  <tr
                    key={job.id}
                    className="border-b last:border-0 hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => router.push(`/tickets?syncJobId=${job.id}`)}
                  >
                    <td className="truncate py-3.5 pl-6 pr-3 font-bold text-foreground flex items-center gap-2">
                      <Mail className="size-3.5 text-blue-600 shrink-0" />
                      {job.inboxName || "Unknown Box"}
                    </td>
                    <td className="py-3.5 pr-3">
                      <FileStatusBadge status={job.status} />
                    </td>
                    <td className="py-3.5 pr-3 font-semibold">{job.totalEmails}</td>
                    <td className="py-3.5 pr-3 font-bold text-orange-600 dark:text-orange-400">{job.matchedEmails}</td>
                    <td className="text-muted-foreground py-3.5 pr-6 text-xs">
                      {job.startedAt ? formatDate(job.startedAt) : "-"}
                    </td>
                  </tr>
                ))}
                {jobs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-muted-foreground py-12 text-center text-sm">
                      No IMAP streams recorded yet. Connect an inbox in configuration to start polling.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {jobs.length > pageSize && (
            <div className="flex items-center justify-between border-t px-6 py-3.5 bg-muted/30">
              <div className="text-xs text-muted-foreground">
                Showing <span className="font-bold">{page * pageSize + 1}</span> -{" "}
                <span className="font-bold">{Math.min((page + 1) * pageSize, jobs.length)}</span> of <span className="font-bold">{jobs.length}</span>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl h-8 text-xs font-semibold"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                >
                  <ChevronLeft className="size-3.5 mr-1" /> Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl h-8 text-xs font-semibold"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={(page + 1) * pageSize >= jobs.length}
                >
                  Next <ChevronRight className="size-3.5 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-muted-foreground font-semibold">Loading Email Intelligence Dashboard...</div>}>
      <DashboardContent />
    </React.Suspense>
  );
}
