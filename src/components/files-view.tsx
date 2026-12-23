"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Download, FileDown, FileUp, ShieldCheck } from "lucide-react";
import { Badge, Button, Checkbox, Field, PageHeader, Section, Select } from "@/components/ui";
import { ErrorBox, Notice, StatusBadge } from "@/components/common";
import { call, fileUrl } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDateTime } from "@/lib/format";
import type { ExportJob, ImportJob } from "@/lib/types";

/**
 * The offline workbook and imports (Figma "Offline workbook"), or the report exports (Figma "Reports and exports").
 * Both pages share this view so a running import or export keeps polling the same way.
 */
export function FilesView({ part }: { part: "workbook" | "exports" }) {
  const t = useTranslations("files");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { assessment, can, reload, lang } = useAssessment();
  const [kind, setKind] = useState<ImportJob["kind"]>("workbook");
  const [job, setJob] = useState<ImportJob | null>(null);
  const [choices, setChoices] = useState<Record<string, "online" | "offline">>({});
  const [format, setFormat] = useState<ExportJob["format"]>("pdf");
  const [language, setLanguage] = useState<"en" | "fr" | "pt">(lang);
  const [anonymise, setAnonymise] = useState(false);
  const [exports, setExports] = useState<ExportJob[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const pending = exports
    .filter((e) => e.status === "queued" || e.status === "running")
    .map((e) => e.id)
    .join(",");
  // Exports render in the worker: follow each until it is done or failed.
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => {
      void Promise.all(pending.split(",").map((id) => call("getExport", { params: { id } }).catch(() => null))).then((rows) =>
        setExports((list) => list.map((e) => rows.find((r) => r?.id === e.id) ?? e)),
      );
    }, 2000);
    return () => clearInterval(timer);
  }, [pending]);
  useEffect(() => {
    if (!job || !["uploaded", "previewed"].includes(job.status)) return;
    const timer = setInterval(
      () =>
        void call("getImport", { params: { id: job.id } })
          .then(setJob)
          .catch(() => undefined),
      2000,
    );
    return () => clearInterval(timer);
  }, [job]);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const upload = () =>
    run(async () => {
      const file = fileInput.current?.files?.[0];
      if (!file) throw new Error(t("chooseFile"));
      const form = new FormData();
      form.append("kind", kind);
      form.append("file", file);
      setJob(await call("createImport", { params: { id: assessment.id }, form }));
      if (fileInput.current) fileInput.current.value = "";
      await reload();
    });
  const resolve = () =>
    run(async () => {
      setJob(await call("resolveImport", { params: { id: job!.id }, body: { items: Object.entries(choices).map(([criterionId, choice]) => ({ criterionId, choice })) } }));
      setChoices({});
      await reload();
    });
  const requestExport = () =>
    run(async () => {
      const created = await call("createExport", { params: { id: assessment.id }, body: { format, language, anonymise } });
      setExports((list) => [created, ...list]);
    });
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={part === "workbook" ? t("workbookTitle") : t("reportsTitle")}
        description={part === "workbook" ? t("workbookPageIntro") : t("reportsPageIntro")}
        actions={
          part === "workbook" && can("workbook.generate") ? (
            <a
              href={fileUrl("getAssessmentWorkbook", { params: { id: assessment.id }, query: { lang } })}
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] bg-primary px-4 text-sm text-white hover:bg-primary-hover"
            >
              <FileDown size={16} aria-hidden /> {t("downloadWorkbook")}
            </a>
          ) : undefined
        }
      />
      <ErrorBox error={error} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {part === "workbook" && can("workbook.generate") && (
          <Section title={t("workbook")} description={t("workbookIntro")}>
            <div className="flex flex-wrap gap-2">
              {(["en", "fr", "pt"] as const).map((l) => (
                <a
                  key={l}
                  href={fileUrl("getAssessmentWorkbook", { params: { id: assessment.id }, query: { lang: l } })}
                  className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-white px-4 text-sm hover:bg-subtle"
                >
                  <FileDown size={16} aria-hidden /> {t("workbookIn", { language: t(`languages.${l}`) })}
                </a>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">{t("workbookNote")}</p>
          </Section>
        )}
        {part === "workbook" && can("import.run") && (
          <section id="import" className="scroll-mt-24">
            <Section title={t("import")} description={t("importIntro")}>
              <div className="flex flex-col gap-3">
                <Field label={t("importKind")} htmlFor="kind">
                  <Select id="kind" value={kind} onChange={(e) => setKind(e.target.value as ImportJob["kind"])}>
                    {(["workbook", "interchange", "operational"] as const).map((k) => (
                      <option key={k} value={k}>
                        {t(`kinds.${k}`)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("file")} htmlFor="import-file">
                  <input id="import-file" ref={fileInput} type="file" className="text-sm" accept=".xlsx,.json,.csv" />
                </Field>
                <div>
                  <Button icon={FileUp} disabled={busy || assessment.status === "closed"} onClick={() => void upload()}>
                    {t("upload")}
                  </Button>
                </div>
                {job && (
                  <div className="rounded-lg border border-line p-3 text-sm">
                    <p className="flex items-center gap-2 font-medium">
                      {t(`kinds.${job.kind}`)} <StatusBadge status={job.status} />
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {t("summary", { rows: job.summary.rows, inserted: job.summary.inserted, unchanged: job.summary.unchanged, conflicts: job.summary.conflicts, refused: job.summary.refused })}
                      {job.ruleApplied && ` · ${t("rule", { rule: job.ruleApplied })}`}
                    </p>
                    {job.summary.messages.length > 0 && (
                      <ul className="mt-2 list-disc pl-5 text-xs text-muted">
                        {job.summary.messages.slice(0, 20).map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    )}
                    {job.conflicts.filter((c) => !c.resolution).length > 0 && (
                      <div className="mt-3 flex flex-col gap-2">
                        <p className="font-medium">{t("conflicts")}</p>
                        {job.conflicts
                          .filter((c) => !c.resolution)
                          .map((c) => (
                            <div key={c.criterionId} className="rounded-lg bg-subtle p-2 text-xs">
                              <p className="font-medium">
                                {c.criterionId} · {c.reason}
                              </p>
                              <p className="text-muted">
                                {t("online", { summary: c.online ? `${c.online.ratingLevel ?? "—"} (${c.online.status})` : "—" })} · {t("offline", { summary: c.offline.summary })}
                              </p>
                              <div className="mt-1 flex gap-3">
                                {(["online", "offline"] as const).map((choice) => (
                                  <label key={choice} className="flex items-center gap-1">
                                    <input
                                      type="radio"
                                      name={`c-${c.criterionId}`}
                                      checked={choices[c.criterionId] === choice}
                                      onChange={() => setChoices((v) => ({ ...v, [c.criterionId]: choice }))}
                                      className="accent-[#172861]"
                                    />
                                    {t(`keep.${choice}`)}
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}
                        <div>
                          <Button size="sm" disabled={busy || Object.keys(choices).length === 0} onClick={() => void resolve()}>
                            {t("resolve")}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Section>
          </section>
        )}
        {part === "exports" && !can("export.run") && <Notice>{t("noExport")}</Notice>}
        {part === "exports" && can("export.run") && (
          <Section title={t("export")} description={t("exportIntro")} className="lg:col-span-2">
            <div className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={t("format")} htmlFor="format">
                  <Select id="format" value={format} onChange={(e) => setFormat(e.target.value as ExportJob["format"])}>
                    {(["pdf", "xlsx", "pptx", "json"] as const).map((f) => (
                      <option key={f} value={f}>
                        {t(`formats.${f}`)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={tApp("language")} htmlFor="export-lang">
                  <Select id="export-lang" value={language} onChange={(e) => setLanguage(e.target.value as typeof language)}>
                    {(["en", "fr", "pt"] as const).map((l) => (
                      <option key={l} value={l}>
                        {t(`languages.${l}`)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <div className="flex items-end">
                  <Checkbox checked={anonymise} onChange={setAnonymise}>
                    {t("anonymise")}
                  </Checkbox>
                </div>
              </div>
              <p className="text-xs text-muted">{anonymise ? t("anonymiseHint") : t("notSharedHint")}</p>
              <div>
                <Button icon={Download} disabled={busy} onClick={() => void requestExport()}>
                  {t("requestExport")}
                </Button>
              </div>
              {exports.length > 0 && (
                <ul className="flex flex-col divide-y divide-line/70 text-sm">
                  {exports.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center gap-3 py-2">
                      <span className="font-medium uppercase">{e.format}</span>
                      <span className="text-muted">{t(`languages.${e.language}`)}</span>
                      {e.anonymise && (
                        <Badge tone="violet" icon={ShieldCheck}>
                          {t("anonymised")}
                        </Badge>
                      )}
                      <StatusBadge status={e.status} />
                      <span className="text-xs text-muted">{formatDateTime(e.createdAt, locale)}</span>
                      {e.error && <span className="text-xs text-danger">{e.error}</span>}
                      {e.status === "done" && (
                        <a href={fileUrl("downloadExport", { params: { id: e.id } })} className="ml-auto text-primary hover:underline">
                          {tApp("download")}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {assessment.status !== "closed" && <Notice>{t("unofficialNote")}</Notice>}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}
