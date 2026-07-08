"use client";

import * as React from "react";
import { Plus, Trash2, Pencil } from "lucide-react";
import { apiGet, apiSend } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ClassificationBadge, MiniBarChart, PageHeader, StatCard } from "@/components/bits";
import { CLASSIFICATION_PALETTE } from "@/lib/shared";
import { scoreKeywords } from "@/lib/scoring";
import type { ApiAction, Classification } from "@/lib/types";

type KeywordDraft = { word: string; weight: number };

export default function ClassificationsConfigPage() {
  const toast = useToast();
  const [classifications, setClassifications] = React.useState<Classification[]>([]);
  const [actions, setActions] = React.useState<ApiAction[]>([]);
  const [editing, setEditing] = React.useState<Classification | null>(null);
  const [busy, setBusy] = React.useState(false);

  const [name, setName] = React.useState("");
  const [color, setColor] = React.useState(CLASSIFICATION_PALETTE[0]);
  const [overallThreshold, setOverallThreshold] = React.useState(30);
  const [autoFire, setAutoFire] = React.useState(false);
  const [confidenceThreshold, setConfidenceThreshold] = React.useState(0.6);
  const [actionId, setActionId] = React.useState<string>("");
  const [keywords, setKeywords] = React.useState<KeywordDraft[]>([]);
  const [sampleText, setSampleText] = React.useState("STOP texting me, unsubscribe");

  const load = React.useCallback(async () => {
    const data = await apiGet<{
      classifications: Classification[];
      actions: ApiAction[];
    }>("/api/meta");
    setClassifications(data.classifications);
    setActions(data.actions);
  }, []);

  React.useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  function resetForm() {
    setEditing(null);
    setName("");
    setColor(CLASSIFICATION_PALETTE[0]);
    setOverallThreshold(30);
    setAutoFire(false);
    setConfidenceThreshold(0.6);
    setActionId("");
    setKeywords([]);
  }

  function startEdit(c: Classification) {
    setEditing(c);
    setName(c.name);
    setColor(c.color);
    setOverallThreshold(c.overallThreshold);
    setAutoFire(c.autoFire);
    setConfidenceThreshold(c.confidenceThreshold);
    setActionId(c.actionId ?? "");
    setKeywords(c.keywords.map((k) => ({ word: k.word, weight: k.weight })));
  }

  function addKeyword() {
    setKeywords((k) => [...k, { word: "", weight: 10 }]);
  }

  async function save() {
    if (!name.trim()) {
      toast("Classification name is required", "error");
      return;
    }
    setBusy(true);
    const body = {
      name,
      color,
      overallThreshold,
      autoFire,
      confidenceThreshold,
      actionId: actionId || null,
      keywords: keywords.filter((k) => k.word.trim()),
    };
    try {
      if (editing) {
        await apiSend(`/api/classifications/${editing.id}`, "PATCH", body);
        toast("Classification updated", "success");
      } else {
        await apiSend("/api/classifications", "POST", body);
        toast("Classification created", "success");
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
    if (!confirm("Delete this classification?")) return;
    setBusy(true);
    try {
      await apiSend(`/api/classifications/${id}`, "DELETE");
      toast("Classification deleted", "success");
      if (editing?.id === id) resetForm();
      await load();
    } catch {
      toast("Delete failed", "error");
    } finally {
      setBusy(false);
    }
  }

  const previewScores = React.useMemo(() => {
    const engineClasses = classifications.map((c) => ({
      id: c.id,
      name: c.name,
      overallThreshold: c.overallThreshold,
      confidenceThreshold: c.confidenceThreshold,
      keywords: c.keywords.map((k) => ({ word: k.word, weight: k.weight })),
    }));
    const draft = editing
      ? {
          id: editing.id,
          name,
          overallThreshold,
          confidenceThreshold,
          keywords: keywords.filter((k) => k.word.trim()),
        }
      : null;
    const classes = draft
      ? engineClasses.map((c) => (c.id === draft.id ? { ...c, ...draft, keywords: draft.keywords } : c))
      : engineClasses;
    if (draft && !editing) {
      classes.push({
        id: "draft",
        name,
        overallThreshold,
        confidenceThreshold,
        keywords: draft.keywords,
      });
    }
    return scoreKeywords(sampleText, classes).slice(0, 5);
  }, [classifications, editing, name, overallThreshold, confidenceThreshold, keywords, sampleText]);
  const autoFireCount = classifications.filter((c) => c.autoFire).length;
  const keywordTotal = classifications.reduce((sum, c) => sum + c.keywords.length, 0);
  const keywordSegments = classifications.map((c) => ({
    name: c.name,
    color: c.color,
    count: c.keywords.length,
  }));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Classifications & Keywords"
        description="Tune response categories, keyword weighting, confidence thresholds, and automated action rules."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Categories" value={classifications.length} hint="Active taxonomy" accent="green" />
        <StatCard label="Keywords" value={keywordTotal} hint="Scoring signals" accent="blue" />
        <StatCard label="Auto Actions" value={autoFireCount} hint="Rules enabled" accent="gold" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{editing ? "Edit classification" : "Add classification"}</CardTitle>
          </CardHeader>
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Opt-Out" />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Color</Label>
                <Input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label>Score threshold</Label>
                <Input
                  type="number"
                  value={overallThreshold}
                  onChange={(e) => setOverallThreshold(Number(e.target.value))}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label>Confidence threshold (auto-fire)</Label>
                <Input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <div>
                <div className="text-sm font-medium">Auto-fire API action</div>
                <div className="text-muted-foreground text-xs">When confidence meets threshold</div>
              </div>
              <Switch checked={autoFire} onCheckedChange={setAutoFire} />
            </div>
            <div className="flex flex-col gap-1">
              <Label>Linked API action</Label>
              <Select value={actionId} onChange={(e) => setActionId(e.target.value)}>
                <option value="">None</option>
                {actions.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label>Keywords</Label>
                <Button size="sm" variant="outline" onClick={addKeyword}>
                  <Plus className="size-3.5" /> Add keyword
                </Button>
              </div>
              {keywords.map((kw, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    placeholder="word or phrase"
                    value={kw.word}
                    onChange={(e) => {
                      const next = [...keywords];
                      next[i] = { ...kw, word: e.target.value };
                      setKeywords(next);
                    }}
                  />
                  <Input
                    type="number"
                    className="w-24"
                    value={kw.weight}
                    onChange={(e) => {
                      const next = [...keywords];
                      next[i] = { ...kw, weight: Number(e.target.value) };
                      setKeywords(next);
                    }}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setKeywords(keywords.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="size-3.5 text-red-500" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Button size="sm" onClick={save} disabled={busy}>
                {editing ? "Update" : "Create"}
              </Button>
              {editing && (
                <Button size="sm" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Score preview</CardTitle>
            <CardDescription>Test how representative text scores against keywords</CardDescription>
          </CardHeader>
          <div className="flex flex-col gap-3">
            <TextareaLike
              value={sampleText}
              onChange={setSampleText}
              placeholder="Type a representative email response..."
            />
            <div className="flex flex-col gap-1.5">
              {previewScores.map(({ c, score }) => (
                <div
                  key={c.id}
                  className="bg-muted/40 flex items-center justify-between rounded-lg px-3 py-2 text-xs"
                >
                  <span>{c.name}</span>
                  <span className={score >= c.overallThreshold ? "font-semibold text-emerald-600" : ""}>
                    {score} / {c.overallThreshold}
                    {score >= c.overallThreshold ? " matched" : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Keyword coverage</CardTitle>
          <CardDescription>Signal depth by classification category</CardDescription>
        </CardHeader>
        <MiniBarChart segments={keywordSegments} height={142} />
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configured classifications</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground border-b text-left text-xs">
                <th className="py-2 pr-3 font-medium">Name</th>
                <th className="py-2 pr-3 font-medium">Threshold</th>
                <th className="py-2 pr-3 font-medium">Keywords</th>
                <th className="py-2 pr-3 font-medium">Auto-fire</th>
                <th className="py-2 pr-3 font-medium">Action</th>
                <th className="py-2 pr-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {classifications.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="py-2 pr-3">
                    <ClassificationBadge name={c.name} color={c.color} />
                  </td>
                  <td className="py-2 pr-3">{c.overallThreshold}</td>
                  <td className="text-muted-foreground py-2 pr-3 text-xs">
                    {c.keywords.length} keywords
                  </td>
                  <td className="py-2 pr-3">{c.autoFire ? "Yes" : "No"}</td>
                  <td className="py-2 pr-3 text-xs">
                    {actions.find((a) => a.id === c.actionId)?.name ?? "—"}
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => startEdit(c)}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => remove(c.id)} disabled={busy}>
                        <Trash2 className="size-3.5 text-red-500" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function TextareaLike({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="border-input bg-card min-h-[120px] w-full rounded-[18px] border px-4 py-3 text-[15px] tracking-[-0.224px] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/35"
    />
  );
}
