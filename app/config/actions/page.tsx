"use client";

import * as React from "react";
import { Plus, Trash2, Pencil, Zap } from "lucide-react";
import { apiGet, apiSend } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MiniBarChart, PageHeader, StatCard } from "@/components/bits";
import type { ActionLog, ApiAction, HttpMethod } from "@/lib/types";

const PARAM_TOKENS = [
  "{{accountId}}",
  "{{response}}",
  "{{classification}}",
  "{{score}}",
  "{{confidence}}",
  "{{vendor}}",
  "{{filename}}",
  "{{timestamp}}",
  "{{phone}}",
  "{{campaign}}",
];

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export default function ActionsConfigPage() {
  const toast = useToast();
  const [actions, setActions] = React.useState<ApiAction[]>([]);
  const [editing, setEditing] = React.useState<ApiAction | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [testResult, setTestResult] = React.useState<ActionLog | null>(null);

  const [name, setName] = React.useState("");
  const [method, setMethod] = React.useState<HttpMethod>("POST");
  const [url, setUrl] = React.useState("https://crm.example.com/api/opt-out");
  const [headersText, setHeadersText] = React.useState(
    '{\n  "Content-Type": "application/json",\n  "X-Api-Key": "{{apiKey}}"\n}'
  );
  const [bodyTemplate, setBodyTemplate] = React.useState(
    JSON.stringify(
      {
        accountId: "{{accountId}}",
        reason: "{{classification}}",
        source: "{{vendor}}",
        message: "{{response}}",
        firedAt: "{{timestamp}}",
      },
      null,
      2
    )
  );

  const load = React.useCallback(async () => {
    const data = await apiGet<{ actions: ApiAction[] }>("/api/actions");
    setActions(data.actions);
  }, []);

  React.useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  function resetForm() {
    setEditing(null);
    setName("");
    setMethod("POST");
    setUrl("https://crm.example.com/api/opt-out");
    setHeadersText('{\n  "Content-Type": "application/json",\n  "X-Api-Key": "{{apiKey}}"\n}');
    setBodyTemplate(
      JSON.stringify(
        {
          accountId: "{{accountId}}",
          reason: "{{classification}}",
          source: "{{vendor}}",
          message: "{{response}}",
          firedAt: "{{timestamp}}",
        },
        null,
        2
      )
    );
    setTestResult(null);
  }

  function startEdit(a: ApiAction) {
    setEditing(a);
    setName(a.name);
    setMethod(a.method);
    setUrl(a.url);
    setHeadersText(JSON.stringify(a.headers, null, 2));
    setBodyTemplate(a.bodyTemplate);
    setTestResult(null);
  }

  function parseHeaders(): Record<string, string> {
    try {
      return JSON.parse(headersText) as Record<string, string>;
    } catch {
      return {};
    }
  }

  function insertToken(token: string, field: "url" | "body") {
    if (field === "url") setUrl((u) => u + token);
    else setBodyTemplate((b) => b + token);
  }

  async function save() {
    if (!name.trim()) {
      toast("Integration name is required", "error");
      return;
    }
    setBusy(true);
    const body = {
      name,
      method,
      url,
      headers: parseHeaders(),
      bodyTemplate,
    };
    try {
      if (editing) {
        await apiSend(`/api/actions/${editing.id}`, "PATCH", body);
        toast("Integration updated", "success");
      } else {
        await apiSend("/api/actions", "POST", body);
        toast("Integration created", "success");
      }
      resetForm();
      await load();
    } catch {
      toast("Save failed", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this integration?")) return;
    setBusy(true);
    try {
      await apiSend(`/api/actions/${id}`, "DELETE");
      toast("Integration deleted", "success");
      if (editing?.id === id) resetForm();
      await load();
    } catch {
      toast("Delete failed", "error");
    } finally {
      setBusy(false);
    }
  }

  async function testAction(id: string) {
    setBusy(true);
    setTestResult(null);
    try {
      const data = await apiSend<{ log: ActionLog }>(`/api/actions/${id}/test`, "POST");
      setTestResult(data.log);
      toast(data.log.success ? "Test succeeded" : "Test failed", data.log.success ? "success" : "error");
    } catch {
      toast("Test failed", "error");
    } finally {
      setBusy(false);
    }
  }

  const methodSegments = METHODS.map((m, index) => ({
    name: m,
    color: ["var(--chart-1)", "var(--chart-4)", "var(--chart-3)", "var(--chart-2)", "var(--chart-5)"][index],
    count: actions.filter((action) => action.method === m).length,
  }));
  const tokenCount = PARAM_TOKENS.filter(
    (token) => url.includes(token) || headersText.includes(token) || bodyTemplate.includes(token)
  ).length;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Integrations"
        description={`Configure CRM and workflow calls with token mapping via {{token}} syntax.`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Integrations" value={actions.length} hint="CRM endpoints" accent="green" />
        <StatCard label="Draft Tokens" value={tokenCount} hint="Dynamic fields" accent="blue" />
        <StatCard
          label="Last Test"
          value={testResult ? (testResult.success ? "OK" : "Fail") : "-"}
          hint="Endpoint check"
          accent={testResult?.success === false ? "coral" : "gold"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{editing ? "Edit integration" : "New integration"}</CardTitle>
            <CardDescription>
              Use tokens from file fields and system variables in URL, headers, and body
            </CardDescription>
          </CardHeader>
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="CRM Opt-Out" />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Method</Label>
                <Select value={method} onChange={(e) => setMethod(e.target.value as HttpMethod)}>
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <Label>URL</Label>
              <Input value={url} onChange={(e) => setUrl(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1">
              <Label>Headers (JSON)</Label>
              <Textarea
                value={headersText}
                onChange={(e) => setHeadersText(e.target.value)}
                className="font-mono text-xs"
                rows={4}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label>Body template</Label>
              <Textarea
                value={bodyTemplate}
                onChange={(e) => setBodyTemplate(e.target.value)}
                className="font-mono text-xs"
                rows={10}
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {PARAM_TOKENS.map((t) => (
                <Button
                  key={t}
                  size="sm"
                  variant="outline"
                  className="font-mono text-[10px]"
                  onClick={() => insertToken(t, "body")}
                >
                  {t}
                </Button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={save} disabled={busy}>
                {editing ? "Update integration" : "Create integration"}
              </Button>
              {editing && (
                <>
                  <Button size="sm" variant="outline" onClick={() => testAction(editing.id)} disabled={busy}>
                    <Zap className="size-3.5" /> Test integration
                  </Button>
                  <Button size="sm" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Test result</CardTitle>
            <CardDescription>Shows the resolved request and response from the selected endpoint</CardDescription>
          </CardHeader>
          {!testResult ? (
            <p className="text-muted-foreground text-xs">
              Save an integration, then click &quot;Test integration&quot; to see the resolved request and
              response.
            </p>
          ) : (
            <div className="flex flex-col gap-2 text-xs">
              <div className={testResult.success ? "text-emerald-600" : "text-red-500"}>
                {testResult.success ? "Success" : "Failed"}
                {testResult.responseStatus ? ` · HTTP ${testResult.responseStatus}` : ""}
              </div>
              <div className="text-muted-foreground font-mono break-all">
                {testResult.requestMethod} {testResult.requestUrl}
              </div>
              <pre className="bg-muted/40 max-h-48 overflow-auto rounded-lg p-2 font-mono text-[10px]">
                {testResult.requestBody}
              </pre>
              <pre className="bg-muted/40 max-h-32 overflow-auto rounded-lg p-2 font-mono text-[10px]">
                {testResult.responseBody}
              </pre>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Integration methods</CardTitle>
          <CardDescription>Configured endpoints by HTTP method</CardDescription>
        </CardHeader>
        <MiniBarChart segments={methodSegments} height={142} />
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="size-4" /> Configured integrations
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground border-b text-left text-xs">
                <th className="py-2 pr-3 font-medium">Name</th>
                <th className="py-2 pr-3 font-medium">Method</th>
                <th className="py-2 pr-3 font-medium">URL</th>
                <th className="py-2 pr-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {actions.map((a) => (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="py-2 pr-3 font-medium">{a.name}</td>
                  <td className="py-2 pr-3 font-mono text-xs">{a.method}</td>
                  <td className="text-muted-foreground max-w-md truncate py-2 pr-3 font-mono text-xs">
                    {a.url}
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => startEdit(a)}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => testAction(a.id)} disabled={busy}>
                        <Zap className="size-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => remove(a.id)} disabled={busy}>
                        <Trash2 className="size-3.5 text-red-500" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {actions.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-muted-foreground py-8 text-center">
                    No integrations yet. Create one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
