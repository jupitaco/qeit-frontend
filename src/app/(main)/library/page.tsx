"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Download, Eye, FileCheck2, PenLine, Plus, RefreshCw, Search, Bot, KeyRound } from "lucide-react";
import { Badge, Button, Checkbox, Field, Input, Modal, PageHeader, Section, SegmentedTabs, Select, Textarea, ButtonLink } from "@/components/ui";
import { ErrorBox, Loading, Notice } from "@/components/common";
import { call, fileUrl } from "@/lib/api";
import { formatDateTime, formatDecimal } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useCall } from "@/lib/use-api";
import type { ReportCatalogItem } from "@/lib/types";

const TABS = ["versions", "weights", "scoring", "principles", "crosswalk", "catalogue", "check"] as const;
type Tab = (typeof TABS)[number];

/** The criteria library: versions and their content, weight sets, scoring rules, principles, crosswalk, report catalogue. */
export default function LibraryPage() {
  const t = useTranslations("library");
  const tShell = useTranslations("shell");
  const tApp = useTranslations("app");
  const { can } = useSession();
  const manage = can("library.manage");
  const tabs = TABS.filter((k) => k !== "check" || manage);
  const [tab, setTab] = useState<Tab>("versions");
  const labels = tabs.map((k) => t(`tabs.${k}`));
  if (!can("library.read")) return <ErrorBox error={tApp("noAccess")} />;
  return (
    <>
      <PageHeader title={t("title")} description={t("intro")} actions={<>{can("api_clients.manage") && <ButtonLink href="/api-clients" variant="secondary" icon={KeyRound}>{tShell("crumbs.api-clients")}</ButtonLink>}{can("settings.manage") && <ButtonLink href="/ai" variant="secondary" icon={Bot}>{tShell("crumbs.ai")}</ButtonLink>}{manage && <ReloadButton />}</>} />
      <div className="mb-5 overflow-x-auto">
        <SegmentedTabs label={t("title")} options={labels} value={labels[tabs.indexOf(tab)]} onChange={(label) => setTab(tabs[labels.indexOf(label)])} />
      </div>
      {tab === "versions" && <Versions />}
      {tab === "weights" && <WeightSets />}
      {tab === "scoring" && <ScoringConfigs />}
      {tab === "principles" && <Principles />}
      {tab === "crosswalk" && <Crosswalk />}
      {tab === "catalogue" && <Catalogue manage={manage} />}
      {tab === "check" && manage && <CheckFile />}
    </>
  );
}

function ReloadButton() {
  const t = useTranslations("library");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ loaded: number; unchanged: number; defects: string[]; warnings: string[] } | null>(null);
  const [error, setError] = useState<Error | null>(null);
  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        variant="secondary"
        icon={RefreshCw}
        disabled={busy}
        onClick={() =>
          void (async () => {
            setBusy(true);
            setError(null);
            try {
              const r = await call("reloadLibrary", {});
              setResult({ loaded: r.loaded.length, unchanged: r.unchanged, defects: r.defects.map((d) => `${d.file} ${d.pointer}: ${d.reason}`), warnings: r.warnings });
            } catch (e) {
              setError(e as Error);
            } finally {
              setBusy(false);
            }
          })()
        }
      >
        {t("reload")}
      </Button>
      <ErrorBox error={error} />
      {result && (
        <Notice tone={result.defects.length ? "warn" : "ok"}>
          {t("reloaded", { loaded: result.loaded, unchanged: result.unchanged, defects: result.defects.length })}
          {[...result.defects, ...result.warnings].length > 0 && <ul className="mt-1 list-disc pl-5 text-xs">{[...result.defects, ...result.warnings].map((d) => <li key={d}>{d}</li>)}</ul>}
        </Notice>
      )}
    </div>
  );
}

function Versions() {
  const t = useTranslations("library");
  const locale = useLocale();
  const versions = useCall("listLibraryVersions", {});
  const [id, setId] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const lang = locale as "en" | "fr" | "pt";
  const detail = useCall("getLibraryVersion", id ? { params: { id }, query: { lang } } : null);
  const dimension = useCall("getLibraryDimension", id && code ? { params: { id, code }, query: { lang } } : null);
  if (versions.loading && !versions.data) return <Loading />;
  return (
    <div className="flex flex-col gap-5">
      <ErrorBox error={versions.error} />
      <Section title={t("versions")}>
        <ul className="flex flex-col divide-y divide-line/70">
          {(versions.data?.items ?? []).map((v) => (
            <li key={v.id} className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {v.frameworkName} {v.version} {v.isDefault && <Badge tone="primary">{t("default")}</Badge>} <Badge tone={v.status === "published" ? "success" : "amber"}>{t(`status.${v.status}`)}</Badge>
                  {v.label && <span className="ml-1 text-muted">· {v.label}</span>}
                </p>
                <p className="text-xs text-muted">{t("counts", { dimensions: v.dimensionCount, criteria: v.criterionCount })} · {t("loaded", { date: formatDateTime(v.loadedAt, locale) })} · {t("questionVersion", { version: v.questionVersion })}</p>
                <p className="break-all font-mono text-xs text-muted">{v.contentHash}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button size="sm" variant="secondary" icon={Eye} onClick={() => { setId(v.id); setCode(null); }}>{t("open")}</Button>
                <a href={fileUrl("getBlankWorkbook", { params: { id: v.id }, query: { lang } })} className="inline-flex h-[30px] items-center gap-1 rounded-lg border border-line-strong px-2 text-xs hover:bg-subtle">
                  <Download size={14} aria-hidden /> {t("workbook")}
                </a>
              </div>
            </li>
          ))}
        </ul>
      </Section>
      {id && (detail.loading && !detail.data ? <Loading /> : detail.error ? <ErrorBox error={detail.error} /> : detail.data && (
        <Section title={`${detail.data.slice.framework.name} ${detail.data.slice.version}`} description={t("edition", { edition: detail.data.slice.framework.edition })}>
          {detail.data.slice.translationFallbacks > 0 && <Notice tone="warn">{t("fallbacks", { count: detail.data.slice.translationFallbacks })}</Notice>}
          <p className="mt-2 text-sm"><span className="text-muted">{t("levels")}:</span> {detail.data.slice.levels.map((l) => `${l.level} ${l.label}`).join(" · ")}</p>
          <div className="mt-3 flex flex-col gap-3">
            {detail.data.slice.domains.map((d) => (
              <div key={d.code}>
                <p className="text-sm font-medium">{d.code} {d.name}</p>
                <p className="text-xs text-muted">{d.question}</p>
                <ul className="mt-1 flex flex-wrap gap-1">
                  {detail.data!.slice.dimensions.filter((x) => x.domain === d.code).map((x) => (
                    <li key={x.code}><Button size="sm" variant={code === x.code ? "primary" : "ghost"} onClick={() => setCode(x.code)}>{x.code} {x.name}</Button></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {detail.data.slice.gates.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("gates")}</p>
              <ul className="mt-1 list-disc pl-5 text-sm">{detail.data.slice.gates.map((g) => <li key={g.id}>{g.label} <span className="text-muted">· {t("capAt", { level: g.capLevel })} · {t(`condition.${g.condition.type}`)}</span></li>)}</ul>
            </div>
          )}
          {detail.data.slice.redFlags.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("redFlags")}</p>
              <ul className="mt-1 list-disc pl-5 text-sm">{detail.data.slice.redFlags.map((g) => <li key={g.id}>{g.label}{g.capLevel !== null && <span className="text-muted"> · {t("capAt", { level: g.capLevel })}</span>}</li>)}</ul>
            </div>
          )}
        </Section>
      ))}
      {id && code && (dimension.loading && !dimension.data ? <Loading /> : dimension.error ? <ErrorBox error={dimension.error} /> : dimension.data && (
        <Section title={`${dimension.data.code} ${dimension.data.name}`} description={dimension.data.definition}>
          <p className="text-sm"><span className="text-muted">{t("question")}:</span> {dimension.data.assessmentQuestion} {dimension.data.questionStatus === "placeholder" && <Badge tone="amber">{t("placeholder")}</Badge>}</p>
          {dimension.data.principleLabels.length > 0 && <p className="mt-1 text-xs text-muted">{t("principles")}: {dimension.data.principleLabels.join(" · ")}</p>}
          <ul className="mt-3 flex flex-col gap-3">
            {dimension.data.criteria.map((c) => (
              <li key={c.id} className="rounded-lg border border-line p-3 text-sm">
                <p className="font-medium">{c.id} {c.title ?? ""} {c.core && <Badge tone="primary">{t("core")}</Badge>} {c.status !== "active" && <Badge tone="neutral">{c.status}</Badge>}</p>
                <p className="mt-1 leading-6">{c.text}</p>
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium">{t("rubric")}</summary>
                  <ol className="mt-1 flex flex-col gap-1 text-xs">{(["1", "2", "3", "4", "5"] as const).map((l) => <li key={l}><span className="font-medium">{l}.</span> {c.rubric[l]}</li>)}</ol>
                </details>
                {c.indicators.length > 0 && <p className="mt-2 text-xs text-muted">{t("indicators")}: {c.indicators.map((i) => `${i.id} ${i.name} (${i.unit})`).join(" · ")}</p>}
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </div>
  );
}

function WeightSets() {
  const t = useTranslations("library");
  const locale = useLocale();
  const list = useCall("listWeightSets", {});
  if (list.loading && !list.data) return <Loading />;
  return (
    <Section title={t("tabs.weights")} description={t("weightsIntro")}>
      <ErrorBox error={list.error} />
      <ul className="flex flex-col divide-y divide-line/70">
        {(list.data?.items ?? []).map((w) => (
          <li key={w.id} className="py-3 text-sm">
            <p className="font-medium">{w.key} {w.version} {w.isDefault && <Badge tone="primary">{t("default")}</Badge>} <span className="text-muted">· {w.libraryKey}</span></p>
            {w.description && <p className="text-muted">{w.description}</p>}
            <p className="mt-1 text-xs text-muted">{Object.entries(w.weights).map(([k, v]) => `${k} ${formatDecimal(v, locale, 4)}`).join(" · ")}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ScoringConfigs() {
  const t = useTranslations("library");
  const list = useCall("listScoringConfigs", {});
  if (list.loading && !list.data) return <Loading />;
  return (
    <Section title={t("tabs.scoring")} description={t("scoringIntro")}>
      <ErrorBox error={list.error} />
      <ul className="flex flex-col divide-y divide-line/70">
        {(list.data?.items ?? []).map((c) => (
          <li key={c.id} className="py-3 text-sm">
            <p className="font-medium">{c.key} {c.version} {c.isDefault && <Badge tone="primary">{t("default")}</Badge>} <Badge tone={c.status === "confirmed" ? "success" : "amber"}>{t(`configStatus.${c.status}`)}</Badge></p>
            {c.description && <p className="text-muted">{c.description}</p>}
            <details className="mt-1">
              <summary className="cursor-pointer text-xs font-medium">{t("settings")}</summary>
              <pre className="mt-1 max-h-80 overflow-auto rounded-lg bg-subtle p-2 text-xs">{JSON.stringify(c.config, null, 2)}</pre>
            </details>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Principles() {
  const t = useTranslations("library");
  const list = useCall("listPrinciples", {});
  if (list.loading && !list.data) return <Loading />;
  return (
    <Section title={t("tabs.principles")} description={t("principlesIntro")}>
      <ErrorBox error={list.error} />
      <div className="flex flex-col gap-2">
        {(list.data?.items ?? []).map((p) => (
          <details key={p.number}>
            <summary className="cursor-pointer text-sm font-medium">{p.number}. {p.label} <span className="text-muted">({p.statements.length})</span></summary>
            <ul className="mt-1 flex flex-col gap-1 pl-4 text-sm">{p.statements.map((s) => <li key={s.code}><span className="font-medium">{s.code}</span> {s.statement}</li>)}</ul>
          </details>
        ))}
      </div>
    </Section>
  );
}

function Crosswalk() {
  const t = useTranslations("library");
  const versions = useCall("listLibraryVersions", {});
  const [code, setCode] = useState("");
  const [version, setVersion] = useState("");
  const [result, setResult] = useState<{ code: string; matches: { legacy: string; current: string; dimensionName: string | null }[] } | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const look = async () => {
    setError(null);
    try {
      setResult(await call("getCrosswalk", { params: { code: code.trim() }, query: version ? { libraryVersionId: version } : {} }));
    } catch (e) {
      setError(e as Error);
      setResult(null);
    }
  };
  return (
    <Section title={t("tabs.crosswalk")} description={t("crosswalkIntro")}>
      <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); void look(); }}>
        <Field label={t("code")} htmlFor="cw-code" hint={t("codeHint")}>
          <Input id="cw-code" icon={Search} compact value={code} onChange={(e) => setCode(e.target.value)} />
        </Field>
        <Field label={t("version")} htmlFor="cw-version">
          <Select id="cw-version" compact value={version} onChange={(e) => setVersion(e.target.value)}>
            <option value="">{t("defaultVersion")}</option>
            {(versions.data?.items ?? []).map((v) => <option key={v.id} value={v.id}>{v.frameworkName} {v.version}</option>)}
          </Select>
        </Field>
        <Button type="submit" size="sm" disabled={!code.trim()}>{t("lookUp")}</Button>
      </form>
      <ErrorBox error={error} />
      {result && (result.matches.length === 0 ? <p className="mt-3 text-sm text-muted">{t("noMatch", { code: result.code })}</p> : (
        <ul className="mt-3 flex flex-col gap-1 text-sm">{result.matches.map((m) => <li key={`${m.legacy}-${m.current}`}><span className="font-medium">{m.legacy}</span> → {m.current} {m.dimensionName && <span className="text-muted">· {m.dimensionName}</span>}</li>)}</ul>
      ))}
    </Section>
  );
}

function Catalogue({ manage }: { manage: boolean }) {
  const t = useTranslations("library");
  const tApp = useTranslations("app");
  const list = useCall("listReportCatalog", {});
  const [editing, setEditing] = useState<ReportCatalogItem | "new" | null>(null);
  const [form, setForm] = useState({ name: "", description: "", frameworks: "", dimensionCodes: "", active: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const split = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);
  const open = (item: ReportCatalogItem | "new") => {
    setForm(item === "new" ? { name: "", description: "", frameworks: "", dimensionCodes: "", active: true } : { name: item.name, description: item.description ?? "", frameworks: item.frameworks.join(", "), dimensionCodes: item.dimensionCodes.join(", "), active: item.active });
    setEditing(item);
  };
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const body = { name: form.name, description: form.description.trim() || null, frameworks: split(form.frameworks), dimensionCodes: split(form.dimensionCodes) };
      if (editing === "new") await call("createReportCatalogItem", { body });
      else if (editing) await call("updateReportCatalogItem", { params: { id: editing.id }, body: { ...body, active: form.active } });
      await list.reload();
      setEditing(null);
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  if (list.loading && !list.data) return <Loading />;
  return (
    <Section title={t("tabs.catalogue")} description={t("catalogueIntro")} action={manage ? <Button size="sm" variant="secondary" icon={Plus} onClick={() => open("new")}>{t("addReport")}</Button> : undefined}>
      <ErrorBox error={list.error} />
      {(list.data?.items ?? []).length === 0 ? <p className="text-sm text-muted">{t("noReports")}</p> : (
        <ul className="flex flex-col divide-y divide-line/70">
          {list.data!.items.map((r) => (
            <li key={r.id} className="flex items-start gap-2 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{r.name} {!r.active && <Badge tone="neutral">{t("inactive")}</Badge>}</p>
                {r.description && <p className="text-muted">{r.description}</p>}
                <p className="text-xs text-muted">{r.frameworks.join(", ") || "—"} · {r.dimensionCodes.join(", ") || t("allDimensions")}</p>
              </div>
              {manage && <Button size="sm" variant="ghost" icon={PenLine} onClick={() => open(r)}>{t("edit")}</Button>}
            </li>
          ))}
        </ul>
      )}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? t("addReport") : t("edit")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>{tApp("cancel")}</Button>
            <Button disabled={busy || form.name.trim().length < 2} onClick={() => void save()}>{tApp("save")}</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <ErrorBox error={error} />
          <Field label={t("reportName")} htmlFor="rc-name"><Input id="rc-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></Field>
          <Field label={t("reportDescription")} htmlFor="rc-desc"><Textarea id="rc-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></Field>
          <Field label={t("frameworks")} htmlFor="rc-fw" hint={t("commaHint")}><Input id="rc-fw" value={form.frameworks} onChange={(e) => setForm((f) => ({ ...f, frameworks: e.target.value }))} /></Field>
          <Field label={t("dimensionCodes")} htmlFor="rc-dims" hint={t("commaHint")}><Input id="rc-dims" value={form.dimensionCodes} onChange={(e) => setForm((f) => ({ ...f, dimensionCodes: e.target.value }))} /></Field>
          {editing !== "new" && <Checkbox checked={form.active} onChange={(active) => setForm((f) => ({ ...f, active }))}>{t("reportActive")}</Checkbox>}
        </div>
      </Modal>
    </Section>
  );
}

function CheckFile() {
  const t = useTranslations("library");
  const [kind, setKind] = useState<"library" | "weight_set" | "scoring_config">("library");
  const [result, setResult] = useState<{ valid: boolean; lines: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const check = async (file: File) => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      let content: unknown;
      try {
        content = JSON.parse(await file.text());
      } catch {
        throw new Error(t("notJson"));
      }
      const r = await call("validateLibrary", { body: { kind, fileName: file.name, content } });
      setResult({ valid: r.valid, lines: [...r.defects.map((d) => `${d.file} ${d.pointer}: ${d.reason}`), ...r.warnings] });
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title={t("tabs.check")} description={t("checkIntro")}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("kind")} htmlFor="check-kind">
          <Select id="check-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="library">{t("kinds.library")}</option>
            <option value="weight_set">{t("kinds.weight_set")}</option>
            <option value="scoring_config">{t("kinds.scoring_config")}</option>
          </Select>
        </Field>
        <Field label={t("file")} htmlFor="check-file" hint={t("fileHint")}>
          <input id="check-file" type="file" accept=".json,application/json" className="text-sm" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void check(f); }} />
        </Field>
      </div>
      <ErrorBox error={error} />
      {result && (
        <Notice tone={result.valid ? "ok" : "warn"}>
          <span className="inline-flex items-center gap-1"><FileCheck2 size={16} aria-hidden /> {result.valid ? t("valid") : t("invalid", { count: result.lines.length })}</span>
          {result.lines.length > 0 && <ul className="mt-1 list-disc pl-5 text-xs">{result.lines.map((l) => <li key={l}>{l}</li>)}</ul>}
        </Notice>
      )}
    </Section>
  );
}
