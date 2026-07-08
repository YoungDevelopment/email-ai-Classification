"use client";

import * as React from "react";
import { apiGet } from "@/lib/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  ClassificationBadge,
  EngineBadge,
  MiniBarChart,
  PageHeader,
  StackedPill,
  StatCard,
  StatusBadge,
  formatDate,
  cnTableRow,
} from "@/components/bits";
import { TicketDrawer } from "@/components/ticket-drawer";
import { TICKET_STATUSES, USERS } from "@/lib/shared";
import { Flag } from "lucide-react";
import type { Classification, Ticket, Inbox } from "@/lib/types";

interface TicketsResponse {
  tickets: Ticket[];
  total: number;
}

export function TicketsView({
  title,
  description,
  fixedFilters = {},
  hideFilters = [],
}: {
  title: string;
  description: string;
  fixedFilters?: Record<string, string>;
  hideFilters?: string[];
}) {
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [total, setTotal] = React.useState(0);
  const [inboxes, setInboxes] = React.useState<Inbox[]>([]);
  const [classifications, setClassifications] = React.useState<Classification[]>([]);
  const [openTicket, setOpenTicket] = React.useState<string | null>(null);

  const [filters, setFilters] = React.useState<Record<string, string>>({
    status: "",
    classificationId: "",
    engine: "",
    assignedTo: "",
    inboxId: "",
    q: "",
  });
  const fixedFilterKey = JSON.stringify(fixedFilters);

  React.useEffect(() => {
    apiGet<{ inboxes: Inbox[]; classifications: Classification[] }>("/api/meta").then(
      (m) => {
        setInboxes(m.inboxes || []);
        setClassifications(m.classifications || []);
      }
    );
  }, []);

  const query = React.useMemo(() => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...fixedFilters })) {
      if (v) params.set(k, v);
    }
    return params.toString();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, fixedFilterKey]);

  const load = React.useCallback(async () => {
    const data = await apiGet<TicketsResponse>(`/api/tickets?${query}`);
    setTickets(data.tickets);
    setTotal(data.total);
  }, [query]);

  React.useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const id = window.setInterval(load, 3000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [load]);

  function set(key: string, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  const show = (key: string) => !hideFilters.includes(key);
  const openCount = tickets.filter((t) => t.status !== "Done").length;
  const flaggedCount = tickets.filter((t) => t.flagged).length;
  const automatedCount = tickets.filter((t) => t.actionLogs.some((log) => log.success)).length;
  const highConfidenceCount = tickets.filter((t) => t.confidence >= 0.8).length;
  const statusSegments = TICKET_STATUSES.map((status, index) => ({
    name: status,
    count: tickets.filter((t) => t.status === status).length,
    color: ["var(--chart-4)", "var(--chart-3)", "var(--chart-5)", "var(--chart-1)"][index],
  }));
  const classificationSegments = classifications
    .map((c) => ({
      name: c.name,
      count: tickets.filter((t) => t.classificationId === c.id).length,
      color: c.color,
    }))
    .filter((s) => s.count > 0)
    .slice(0, 7);
  const queueSegments = [
    { name: "Keyword", color: "var(--chart-1)", count: tickets.filter((t) => t.engine === "keyword").length },
    { name: "AI", color: "var(--chart-4)", count: tickets.filter((t) => t.engine === "ai").length },
    { name: "Review", color: "var(--chart-5)", count: tickets.filter((t) => t.engine === "none").length },
  ];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={title} description={description} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Visible Tickets" value={total} hint="Current filter" accent="green" />
        <StatCard label="Open Work" value={openCount} hint="Needs action" accent="gold" />
        <StatCard label="High Confidence" value={highConfidenceCount} hint="80%+" accent="blue" />
        <StatCard label="Flagged" value={flaggedCount} hint="Priority review" accent="coral" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <Card>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-[15px] font-semibold">Queue health</div>
              <div className="mt-1 text-[13px] text-muted-foreground">
                Status, confidence, and automation coverage
              </div>
            </div>
            <div className="rounded-full bg-primary/8 px-3 py-1 text-[12px] font-semibold text-primary">
              {automatedCount} automated
            </div>
          </div>
          <div className="mt-5 space-y-5">
            <StackedPill segments={statusSegments} />
            <StackedPill segments={queueSegments} />
          </div>
        </Card>
        <Card>
          <div className="text-[15px] font-semibold">Classification volume</div>
          <div className="mt-1 text-[13px] text-muted-foreground">
            Top categories in this queue
          </div>
          <div className="mt-4">
            <MiniBarChart segments={classificationSegments} height={150} />
          </div>
        </Card>
      </div>

      <Card className="gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {show("q") && (
            <Input
              placeholder="Search account or message…"
              value={filters.q}
              onChange={(e) => set("q", e.target.value)}
              className="w-56"
            />
          )}
          {show("status") && (
            <Select
              value={filters.status}
              onChange={(e) => set("status", e.target.value)}
              className="w-40"
            >
              <option value="">All statuses</option>
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          )}
          {show("classificationId") && (
            <Select
              value={filters.classificationId}
              onChange={(e) => set("classificationId", e.target.value)}
              className="w-44"
            >
              <option value="">All classifications</option>
              {classifications.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="unclassified">Unclassified</option>
            </Select>
          )}
          {show("engine") && (
            <Select
              value={filters.engine}
              onChange={(e) => set("engine", e.target.value)}
              className="w-36"
            >
              <option value="">All engines</option>
              <option value="keyword">Keyword</option>
              <option value="ai">AI</option>
              <option value="none">Unclassified</option>
            </Select>
          )}
          {show("assignedTo") && (
            <Select
              value={filters.assignedTo}
              onChange={(e) => set("assignedTo", e.target.value)}
              className="w-44"
            >
              <option value="">Anyone</option>
              {USERS.map((u) => (
                <option key={u.id} value={u.name}>
                  {u.name}
                </option>
              ))}
            </Select>
          )}
          {show("inboxId") && (
            <Select
              value={filters.inboxId}
              onChange={(e) => set("inboxId", e.target.value)}
              className="w-44"
            >
              <option value="">All inboxes</option>
              {inboxes.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </Select>
          )}
          <span className="text-muted-foreground ml-auto text-[13px]">
            {total} tickets
          </span>
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground border-b text-left text-xs">
                <th className="py-2 pr-3 font-medium">Account</th>
                <th className="py-2 pr-3 font-medium">Email</th>
                <th className="py-2 pr-3 font-medium">Classification</th>
                <th className="py-2 pr-3 font-medium">Engine</th>
                <th className="py-2 pr-3 font-medium">Conf.</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Assigned</th>
                <th className="py-2 pr-3 font-medium">Received</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr
                  key={t.id}
                  className={cnTableRow(false)}
                  onClick={() => setOpenTicket(t.id)}
                >
                  <td className="py-2 pr-3 font-mono text-xs">{t.accountId}</td>
                  <td className="max-w-[260px] truncate py-2 pr-3">
                    {t.flagged && (
                      <Flag className="mr-1 inline size-3 text-red-500" />
                    )}
                    {t.emailBody}
                  </td>
                  <td className="py-2 pr-3">
                    <ClassificationBadge
                      name={t.classificationName}
                      color={t.classificationColor}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <EngineBadge engine={t.engine} />
                  </td>
                  <td className="py-2 pr-3">{Math.round(t.confidence * 100)}%</td>
                  <td className="py-2 pr-3">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="text-muted-foreground py-2 pr-3">
                    {t.assignedTo ?? "—"}
                  </td>
                  <td className="text-muted-foreground py-2 pr-3">
                    {formatDate(t.receivedAt)}
                  </td>
                </tr>
              ))}
              {tickets.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-muted-foreground py-8 text-center">
                    No tickets match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <TicketDrawer
        ticketId={openTicket}
        open={openTicket !== null}
        onClose={() => setOpenTicket(null)}
        onChanged={load}
      />
    </div>
  );
}
