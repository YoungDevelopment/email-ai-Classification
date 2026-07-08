"use client";

import * as React from "react";
import { Plus, Trash2, Pencil, Mail, Layers, ShieldAlert } from "lucide-react";
import { apiGet, apiSend } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageHeader, StatCard } from "@/components/bits";
import type { Inbox, EmailTemplate } from "@/lib/types";

type TemplateDraft = {
  id?: string;
  name: string;
  subjectLines: string;
  accountIdKeyword: string;
  secondaryKeywords: string;
};

export default function InboxesConfigPage() {
  const toast = useToast();
  const [inboxes, setInboxes] = React.useState<Inbox[]>([]);
  const [editing, setEditing] = React.useState<Inbox | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Inbox form fields
  const [name, setName] = React.useState("");
  const [host, setHost] = React.useState("");
  const [port, setPort] = React.useState(993);
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [tls, setTls] = React.useState(true);

  // Templates in current draft
  const [templates, setTemplates] = React.useState<TemplateDraft[]>([]);

  const load = React.useCallback(async () => {
    try {
      const data = await apiGet<{ inboxes: Inbox[] }>("/api/inboxes");
      setInboxes(data.inboxes || []);
    } catch {
      toast("Failed to load inboxes", "error");
    }
  }, [toast]);

  React.useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  function resetForm() {
    setEditing(null);
    setName("");
    setHost("");
    setPort(993);
    setUsername("");
    setPassword("");
    setTls(true);
    setTemplates([]);
  }

  function startEdit(i: Inbox) {
    setEditing(i);
    setName(i.name);
    setHost(i.host);
    setPort(i.port);
    setUsername(i.username);
    setPassword(i.password || "");
    setTls(i.tls);
    setTemplates(
      (i.templates || []).map((t) => ({
        id: t.id,
        name: t.name,
        subjectLines: t.subjectLines.join(", "),
        accountIdKeyword: t.accountIdKeyword,
        secondaryKeywords: t.secondaryKeywords.join(", "),
      }))
    );
  }

  function addTemplate() {
    setTemplates((t) => [
      ...t,
      {
        name: "New Template",
        subjectLines: "Support Request, Help",
        accountIdKeyword: "Account ID:",
        secondaryKeywords: "urgent, issue",
      },
    ]);
  }

  async function save() {
    if (!name.trim() || !host.trim() || !username.trim()) {
      toast("Name, Host, and Username are required", "error");
      return;
    }
    setBusy(true);

    const parsedTemplates = templates.map((t) => ({
      id: t.id,
      name: t.name.trim() || "Default Template",
      subjectLines: t.subjectLines
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      accountIdKeyword: t.accountIdKeyword.trim() || "Account ID:",
      secondaryKeywords: t.secondaryKeywords
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    }));

    const body = {
      name: name.trim(),
      host: host.trim(),
      port: Number(port) || 993,
      username: username.trim(),
      password,
      tls,
      templates: parsedTemplates,
    };

    try {
      if (editing) {
        await apiSend(`/api/inboxes/${editing.id}`, "PATCH", body);
        toast("Inbox updated successfully", "success");
      } else {
        await apiSend("/api/inboxes", "POST", body);
        toast("Inbox created successfully", "success");
      }
      resetForm();
      await load();
    } catch {
      toast("Save failed. Please check parameters.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Are you sure you want to delete this inbox and all its templates?")) return;
    setBusy(true);
    try {
      await apiSend(`/api/inboxes/${id}`, "DELETE");
      toast("Inbox deleted", "success");
      if (editing?.id === id) resetForm();
      await load();
    } catch {
      toast("Delete failed", "error");
    } finally {
      setBusy(false);
    }
  }

  const totalTemplates = inboxes.reduce((sum, i) => sum + (i.templates?.length || 0), 0);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Inboxes & Email Templates"
        description="Configure IMAP email connections, define subject filters, and set keyword rules for extracting Account IDs and filtering emails."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Connected Inboxes" value={inboxes.length} hint="Active IMAP streams" accent="green" />
        <StatCard label="Email Templates" value={totalTemplates} hint="Matching criteria rules" accent="blue" />
        <StatCard label="SSL/TLS Secured" value={inboxes.filter((i) => i.tls).length} hint="Encrypted connections" accent="gold" />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Editor Form */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="size-5 text-primary" />
                {editing ? "Edit Inbox Connection" : "Connect New Inbox"}
              </CardTitle>
              <CardDescription>
                Provide credentials for IMAP sync. Passwords are stored securely for background polling.
              </CardDescription>
            </CardHeader>
            <div className="flex flex-col gap-4 p-6 pt-0">
              <div className="flex flex-col gap-1.5">
                <Label>Inbox Friendly Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Customer Success" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 flex flex-col gap-1.5">
                  <Label>IMAP Host</Label>
                  <Input value={host} onChange={(e) => setHost(e.target.value)} placeholder="imap.gmail.com" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Port</Label>
                  <Input type="number" value={port} onChange={(e) => setPort(Number(e.target.value))} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Username / Email</Label>
                  <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="support@company.com" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Password / App Key</Label>
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border bg-muted/20 px-4 py-3">
                <div>
                  <div className="text-sm font-semibold">Use SSL / TLS Encryption</div>
                  <div className="text-xs text-muted-foreground">Required for Gmail, Outlook, and modern mail servers</div>
                </div>
                <Switch checked={tls} onCheckedChange={setTls} />
              </div>

              {/* Template Definition Section */}
              <div className="mt-4 border-t pt-4 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold flex items-center gap-1.5">
                      <Layers className="size-4 text-blue-500" />
                      Email Processing Templates
                    </h4>
                    <p className="text-xs text-muted-foreground">Define how emails in this inbox are matched and parsed.</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={addTemplate} type="button">
                    <Plus className="size-3.5 mr-1" /> Add Template
                  </Button>
                </div>

                {templates.length === 0 && (
                  <div className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground bg-muted/10">
                    No templates configured. Click "Add Template" to define subject matches and Account ID keywords.
                  </div>
                )}

                {templates.map((tmpl, idx) => (
                  <div key={idx} className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm relative group">
                    <button
                      type="button"
                      onClick={() => setTemplates(templates.filter((_, i) => i !== idx))}
                      className="absolute top-3 right-3 text-muted-foreground hover:text-red-500 transition-colors"
                      title="Remove template"
                    >
                      <Trash2 className="size-4" />
                    </button>

                    <div className="flex flex-col gap-1 pr-6">
                      <Label className="text-xs">Template Name</Label>
                      <Input
                        size={1}
                        value={tmpl.name}
                        onChange={(e) => {
                          const next = [...templates];
                          next[idx] = { ...tmpl, name: e.target.value };
                          setTemplates(next);
                        }}
                        placeholder="e.g. Renewal Notice"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Subject Line Match (comma-separated)</Label>
                      <Input
                        value={tmpl.subjectLines}
                        onChange={(e) => {
                          const next = [...templates];
                          next[idx] = { ...tmpl, subjectLines: e.target.value };
                          setTemplates(next);
                        }}
                        placeholder="Your subscription is renewing, Invoice Attached"
                      />
                      <span className="text-[10px] text-muted-foreground">System only processes emails whose subject matches at least one of these.</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs">Account ID Keyword</Label>
                        <Input
                          value={tmpl.accountIdKeyword}
                          onChange={(e) => {
                            const next = [...templates];
                            next[idx] = { ...tmpl, accountIdKeyword: e.target.value };
                            setTemplates(next);
                          }}
                          placeholder="Account ID:"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label className="text-xs">Secondary Keywords</Label>
                        <Input
                          value={tmpl.secondaryKeywords}
                          onChange={(e) => {
                            const next = [...templates];
                            next[idx] = { ...tmpl, secondaryKeywords: e.target.value };
                            setTemplates(next);
                          }}
                          placeholder="Renewal, Urgent"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <Button onClick={save} disabled={busy} className="flex-1">
                  {editing ? "Update Inbox Configuration" : "Save & Connect Inbox"}
                </Button>
                {editing && (
                  <Button variant="outline" onClick={resetForm} disabled={busy}>
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* List of Configured Inboxes */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Configured Inboxes ({inboxes.length})</CardTitle>
              <CardDescription>Manage your active IMAP connections and inspect their associated templates.</CardDescription>
            </CardHeader>
            <div className="p-6 pt-0 flex flex-col gap-4">
              {inboxes.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground border rounded-2xl bg-muted/10">
                  No inboxes connected yet. Connect an IMAP account on the left to start processing emails.
                </div>
              ) : (
                inboxes.map((inbox) => (
                  <div key={inbox.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary">
                          <Mail className="size-5" />
                        </div>
                        <div>
                          <div className="text-base font-bold flex items-center gap-2">
                            {inbox.name}
                            <span className="text-[11px] px-2 py-0.5 rounded-full font-normal bg-muted text-muted-foreground border">
                              {inbox.host}:{inbox.port}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">{inbox.username} • {inbox.tls ? "TLS Enabled" : "No TLS"}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={() => startEdit(inbox)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => remove(inbox.id)} disabled={busy}>
                          <Trash2 className="size-4 text-red-500" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-2 border-t pt-3">
                      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Layers className="size-3.5" />
                        Configured Templates ({inbox.templates?.length || 0})
                      </div>
                      {(inbox.templates?.length || 0) === 0 ? (
                        <div className="text-xs text-amber-600 bg-amber-500/10 p-2.5 rounded-lg flex items-center gap-2">
                          <ShieldAlert className="size-4 shrink-0" />
                          No templates attached. Emails won't be matched or classified until a template is defined.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {inbox.templates?.map((t) => (
                            <div key={t.id} className="rounded-xl bg-muted/30 border p-3 flex flex-col gap-1 text-xs">
                              <div className="font-bold text-foreground">{t.name}</div>
                              <div className="text-muted-foreground truncate" title={t.subjectLines.join(", ")}>
                                <span className="font-semibold text-foreground/80">Subjects:</span> {t.subjectLines.join(", ") || "Any"}
                              </div>
                              <div className="text-muted-foreground truncate">
                                <span className="font-semibold text-foreground/80">ID Keyword:</span> {t.accountIdKeyword}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
