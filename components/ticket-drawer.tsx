"use client";

import * as React from "react";
import { Flag, Send, Zap } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  ClassificationBadge,
  EngineBadge,
  StatusBadge,
  formatDate,
} from "@/components/bits";
import { apiGet, apiSend } from "@/lib/client";
import { useToast } from "@/components/toast";
import { useRole } from "@/components/role-context";
import { TICKET_STATUSES, USERS } from "@/lib/shared";
import type { EscalationTarget, Ticket, TicketStatus } from "@/lib/types";

const ESCALATIONS: EscalationTarget[] = ["None", "Compliance", "Operations"];

export function TicketDrawer({
  ticketId,
  open,
  onClose,
  onChanged,
}: {
  ticketId: string | null;
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}) {
  const [ticket, setTicket] = React.useState<Ticket | null>(null);
  const [remark, setRemark] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const toast = useToast();
  const { user } = useRole();

  const load = React.useCallback(async () => {
    if (!ticketId) return;
    try {
      const data = await apiGet<{ ticket: Ticket }>(`/api/tickets/${ticketId}`);
      setTicket(data.ticket);
    } catch {
      // ignore
    }
  }, [ticketId]);

  React.useEffect(() => {
    if (open && ticketId) void load();
  }, [open, ticketId, load]);

  async function patch(body: Record<string, unknown>) {
    if (!ticket) return;
    setBusy(true);
    try {
      const data = await apiSend<{ ticket: Ticket }>(
        `/api/tickets/${ticket.id}`,
        "PATCH",
        body
      );
      setTicket(data.ticket);
      onChanged?.();
    } catch {
      toast("Update failed", "error");
    } finally {
      setBusy(false);
    }
  }

  async function addRemark() {
    if (!remark.trim()) return;
    await patch({ remark: { author: user.name, text: remark } });
    setRemark("");
    toast("Remark added", "success");
  }

  async function fireAction() {
    if (!ticket) return;
    setBusy(true);
    try {
      const data = await apiSend<{ ticket: Ticket }>(
        `/api/tickets/${ticket.id}/action`,
        "POST"
      );
      setTicket(data.ticket);
      onChanged?.();
      toast("Action fired", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Action failed", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={ticket ? `Ticket · ${ticket.accountId}` : "Ticket"}
    >
      {!ticket ? (
        <div className="text-muted-foreground text-sm">Loading…</div>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <ClassificationBadge
              name={ticket.classificationName}
              color={ticket.classificationColor}
            />
            <StatusBadge status={ticket.status} />
            <EngineBadge engine={ticket.engine} />
            {ticket.flagged && (
              <span className="flex items-center gap-1 text-xs text-red-500">
                <Flag className="size-3" /> Flagged
              </span>
            )}
            {ticket.escalation !== "None" && (
              <span className="text-xs text-orange-500">
                Escalated → {ticket.escalation}
              </span>
            )}
          </div>

          <div className="bg-muted/40 rounded-lg p-3 text-sm">
            <div className="text-xs text-muted-foreground mb-1">Subject: {ticket.emailSubject}</div>
            “{ticket.emailBody}”
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <Detail label="Account ID" value={ticket.accountId} />
            <Detail label="Received" value={formatDate(ticket.receivedAt)} />
            <Detail label="Inbox" value={ticket.inboxName} />
            <Detail label="Sender" value={ticket.senderAddress} />
            <Detail label="Score" value={String(ticket.score)} />
            <Detail label="Confidence" value={`${Math.round(ticket.confidence * 100)}%`} />
            {ticket.matchedKeywords.length > 0 && (
              <Detail
                label="Matched keywords"
                value={ticket.matchedKeywords.join(", ")}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <Label>Status</Label>
              <Select
                value={ticket.status}
                disabled={busy}
                onChange={(e) => patch({ status: e.target.value as TicketStatus })}
              >
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label>Assigned to</Label>
              <Select
                value={ticket.assignedTo ?? ""}
                disabled={busy}
                onChange={(e) =>
                  patch({ assignedTo: e.target.value || null })
                }
              >
                <option value="">Unassigned</option>
                {USERS.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label>Escalate to</Label>
              <Select
                value={ticket.escalation}
                disabled={busy}
                onChange={(e) =>
                  patch({ escalation: e.target.value as EscalationTarget })
                }
              >
                {ESCALATIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label>Flag</Label>
              <Button
                variant={ticket.flagged ? "destructive" : "outline"}
                size="sm"
                disabled={busy}
                onClick={() => patch({ flagged: !ticket.flagged })}
              >
                <Flag className="size-4" />
                {ticket.flagged ? "Unflag" : "Flag"}
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              disabled={busy || !ticket.classificationId}
              onClick={fireAction}
            >
              <Zap className="size-4" /> Trigger action manually
            </Button>
            {ticket.status !== "Done" && (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => patch({ status: "Done" })}
              >
                Mark as done
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label>Remarks</Label>
            <div className="flex flex-col gap-2">
              {ticket.remarks.length === 0 && (
                <div className="text-muted-foreground text-xs">No remarks yet.</div>
              )}
              {ticket.remarks.map((r) => (
                <div key={r.id} className="bg-muted/40 rounded-lg p-2 text-xs">
                  <div className="mb-0.5 flex justify-between">
                    <span className="font-medium">{r.author}</span>
                    <span className="text-muted-foreground">
                      {formatDate(r.createdAt)}
                    </span>
                  </div>
                  <div>{r.text}</div>
                </div>
              ))}
            </div>
            <Textarea
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Add a remark…"
              className="font-sans"
            />
            <div className="flex justify-end">
              <Button size="sm" variant="outline" disabled={busy} onClick={addRemark}>
                <Send className="size-4" /> Add remark
              </Button>
            </div>
          </div>

          {ticket.actionLogs.length > 0 && (
            <div className="flex flex-col gap-2">
              <Label>Action history</Label>
              {ticket.actionLogs.map((log) => (
                <div key={log.id} className="bg-muted/40 rounded-lg p-2 text-xs">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-medium">
                      {log.apiActionName} ({log.trigger})
                    </span>
                    <span
                      className={
                        log.success ? "text-emerald-500" : "text-red-500"
                      }
                    >
                      {log.success ? "Success" : "Failed"}{" "}
                      {log.responseStatus ? `· ${log.responseStatus}` : ""}
                    </span>
                  </div>
                  <div className="text-muted-foreground font-mono break-all">
                    {log.requestMethod} {log.requestUrl}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted/40 rounded-lg p-2">
      <div className="text-muted-foreground text-[11px]">{label}</div>
      <div className="font-medium break-words">{value}</div>
    </div>
  );
}
