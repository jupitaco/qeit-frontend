"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Badge, Button, Input, PageHeader, Section, Select, Switch, Textarea } from "@/components/ui";
import { ErrorBox, Loading } from "@/components/common";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

type Value = unknown;
type Settings = Record<string, Value>;

/** Where each open point is recorded in the clarification log. */
const LOG: Record<string, number> = {
  "scoring.medianDecimals": 5,
  "scoring.weakestSegmentRule": 8,
  "scoring.categories": 9,
  "confidence.reviewerMayOverride": 13,
  "governance.permissionRequired": 24,
  "plan.ownersRequired": 47,
};
const CHOICES: Record<string, string[]> = {
  "governance.signoffBody": ["central-bank", "joint-committee", "other"],
  "review.defaultMode": ["maker-checker", "single"],
};
const GROUPS = [
  ["scoring.medianDecimals", "scoring.weakestSegmentRule", "scoring.categories", "scoring.bands", "confidence.reviewerMayOverride"],
  ["governance.permissionRequired", "governance.signoffBody", "review.defaultMode", "plan.ownersRequired"],
  ["ai.enabled", "ai.model", "uploads.maxMb", "retention.years", "retention.freeTextNote", "security.idleMinutes", "security.maxConcurrentUsers"],
  ["evidence.marketReports"],
];
/** The one setting an assessment lead keeps. */
const LEAD_KEYS = ["evidence.marketReports"];

function RowsEditor({ value, onChange, columns }: { value: Record<string, unknown>[]; onChange: (v: Record<string, unknown>[]) => void; columns: { key: string; type: "text" | "number" }[] }) {
  const tApp = useTranslations("app");
  const t = useTranslations("settings");
  return (
    <div className="flex flex-col gap-2">
      {value.map((row, i) => (
        <div key={i} className="flex gap-2">
          {columns.map((c) => (
            <Input
              key={c.key}
              compact
              aria-label={`${c.key} ${i + 1}`}
              type={c.type}
              value={String(row[c.key] ?? "")}
              onChange={(e) => onChange(value.map((r, j) => (j === i ? { ...r, [c.key]: c.type === "number" ? Number(e.target.value) : e.target.value } : r)))}
              className={c.type === "number" ? "w-24" : "flex-1"}
            />
          ))}
          <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`${tApp("remove")} ${i + 1}`} className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger">
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      <div>
        <Button size="sm" variant="secondary" icon={Plus} onClick={() => onChange([...value, Object.fromEntries(columns.map((c) => [c.key, c.type === "number" ? 1 : ""]))])}>
          {t("addRow")}
        </Button>
      </div>
    </div>
  );
}

/** The market's settings, each an open point the programme is still confirming (clarification log). */
export default function SettingsPage() {
  const t = useTranslations("settings");
  const ta = useTranslations("assessments");
  const tApp = useTranslations("app");
  const { can } = useSession();
  const { data, error, loading, reload } = useApi<{ settings: Settings; defaults: Settings }>("/settings");
  const [draft, setDraft] = useState<Settings>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  useEffect(() => {
    if (data) setDraft(data.settings);
  }, [data]);
  const admin = can("settings.manage");
  if (!admin && !can("assessments.manage")) return <ErrorBox error={tApp("noAccess")} />;
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorBox error={error} onRetry={reload} />;
  const same = (a: Value, b: Value) => JSON.stringify(a) === JSON.stringify(b);
  const put = async (key: string, value: Value | undefined) => {
    setBusyKey(key);
    setSaveError(null);
    try {
      const clean = key === "evidence.marketReports" && Array.isArray(value) ? value.filter((v) => String(v).trim()) : value;
      await api(`/settings/${encodeURIComponent(key)}`, { method: "PUT", body: clean === undefined ? {} : { value: clean } });
      await reload();
    } catch (e) {
      setSaveError(`${key}: ${(e as Error).message}`);
    } finally {
      setBusyKey(null);
    }
  };
  // Until the draft is filled, show the stored values.
  const current = (key: string) => (key in draft ? draft[key] : data.settings[key]);
  const control = (key: string) => {
    const value = current(key);
    const fallback = data.defaults[key];
    const set = (v: Value) => setDraft((d) => ({ ...d, [key]: v }));
    if (CHOICES[key])
      return (
        <Select compact className="w-72" aria-label={t(`keys.${key.replace(/\./g, "_")}` as never)} value={String(value)} onChange={(e) => set(e.target.value)}>
          {CHOICES[key].map((c) => <option key={c} value={c}>{ta.has(c) ? ta(c as never) : c}</option>)}
        </Select>
      );
    if (typeof fallback === "boolean") return <Switch checked={Boolean(value)} onChange={set} label={value ? tApp("yes") : tApp("no")} />;
    if (typeof fallback === "number" || fallback === null)
      return (
        <Input compact type="number" min={0} className="w-32" aria-label={t(`keys.${key.replace(/\./g, "_")}` as never)} value={value === null || value === undefined ? "" : String(value)} onChange={(e) => set(e.target.value === "" ? null : Number(e.target.value))} />
      );
    if (key === "scoring.categories")
      return <RowsEditor value={value as Record<string, unknown>[]} onChange={set} columns={[{ key: "key", type: "text" }, { key: "name", type: "text" }, { key: "level", type: "number" }]} />;
    if (key === "evidence.marketReports")
      return (
        <RowsEditor
          value={((value as string[]) ?? []).map((name) => ({ name }))}
          onChange={(rows) => set(rows.map((row) => String(row.name ?? "")).filter((name, i, all) => name.trim() || i === all.length - 1))}
          columns={[{ key: "name", type: "text" }]}
        />
      );
    if (key === "scoring.bands") return <RowsEditor value={value as Record<string, unknown>[]} onChange={set} columns={[{ key: "name", type: "text" }, { key: "min", type: "number" }]} />;
    if (key === "retention.freeTextNote") return <Textarea aria-label={t(`keys.${key.replace(/\./g, "_")}` as never)} value={String(value ?? "")} onChange={(e) => set(e.target.value)} className="min-h-16" />;
    return <Input compact className="w-72" aria-label={t(`keys.${key.replace(/\./g, "_")}` as never)} value={String(value ?? "")} onChange={(e) => set(e.target.value)} />;
  };
  return (
    <>
      <PageHeader title={t("title")} description={admin ? t("intro") : t("leadIntro")} />
      <div className="flex flex-col gap-5">
        <ErrorBox error={saveError} />
        {GROUPS.map((group) => (admin ? group : group.filter((key) => LEAD_KEYS.includes(key)))).filter((group) => group.length > 0).map((keys, gi) => (
          <Section key={gi}>
            <ul className="divide-y divide-line/70">
              {keys.map((key) => {
                const changed = !same(data.settings[key], data.defaults[key]);
                const pending = !same(current(key), data.settings[key]);
                return (
                  <li key={key} className="flex flex-col gap-3 py-3 lg:flex-row lg:items-start">
                    <div className="min-w-0 lg:w-[42%]">
                      <p className="text-sm font-medium">{t(`keys.${key.replace(/\./g, "_")}` as never)}</p>
                      <p className="mt-1 flex flex-wrap gap-1">
                        <Badge>{key}</Badge>
                        {LOG[key] && <Badge tone="violet">{t("log", { n: LOG[key] })}</Badge>}
                        {changed ? <Badge tone="amber">{t("changed")}</Badge> : <Badge tone="success">{t("default")}</Badge>}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1">{control(key)}</div>
                    <div className="flex gap-2">
                      <Button size="sm" icon={Save} disabled={!pending || busyKey === key} onClick={() => void put(key, current(key))}>{tApp("save")}</Button>
                      <Button size="sm" variant="ghost" icon={RotateCcw} disabled={!changed || busyKey === key} onClick={() => void put(key, undefined)} title={t("reset")}>
                        <span className="sr-only">{t("reset")}</span>
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>
        ))}
      </div>
    </>
  );
}
