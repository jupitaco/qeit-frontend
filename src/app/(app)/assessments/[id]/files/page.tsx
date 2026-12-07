"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Download, FileDown, FileSpreadsheet, Upload } from "lucide-react";
import { Button, Section, Select } from "@/components/ui";
import { ErrorBox, Notice, StatusBadge } from "@/components/common";
import { api, fileUrl, isDemo } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

type ExportRow = { id: string; format: "pdf" | "xlsx" | "pptx"; language: string; status: string; fileName: string | null; error: string | null; createdAt: string };
type ImportRow = {
  id: string; fileName: string; status: string; error: string | null; createdAt: string;
  summary: { created?: string[]; updated?: string[]; unchanged?: string[]; conflicts?: { criterionId: string; reason: string }[]; faults?: string[] } | null;
};

/** Exports in three formats and three languages (FR-QEIT-26), and the offline workbook (NFR-QEIT-02, FR-QEIT-31). */
export default function FilesPage() {
  const t = useTranslations("files");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { can } = useSession();
  const { assessment, reload } = useAssessment();
  const exportsList = useApi<{ exports: ExportRow[] }>(can("exports.create") ? `/assessments/${assessment.id}/exports` : null);
  const importsList = useApi<{ imports: ImportRow[] }>(can("workbook.use") ? `/assessments/${assessment.id}/imports` : null);
  const [format, setFormat] = useState<"pdf" | "xlsx" | "pptx">("pdf");
  const [language, setLanguage] = useState(locale);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const workbookInput = useRef<HTMLInputElement>(null);
  const working = (rows?: { status: string }[]) => rows?.some((row) => row.status === "queued" || row.status === "running");
  const pendingExports = working(exportsList.data?.exports);
  const pendingImports = working(importsList.data?.imports);
  useEffect(() => {
    if (!pendingExports && !pendingImports) return;
    const timer = setInterval(() => {
      if (pendingExports) void exportsList.reload();
      if (pendingImports) void importsList.reload().then(() => reload());
    }, 3000);
    return () => clearInterval(timer);
  }, [pendingExports, pendingImports, exportsList.reload, importsList.reload, reload]);
  const requestExport = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/assessments/${assessment.id}/exports`, { body: { format, language } });
      await exportsList.reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const importWorkbook = async () => {
    const file = workbookInput.current?.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      await api(`/assessments/${assessment.id}/workbook`, { form });
      if (workbookInput.current) workbookInput.current.value = "";
      await importsList.reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (isDemo()) return <Notice>{t("demoNote")}</Notice>;
  const conflictText = (reason: string) => (t.has(`conflictReasons.${reason}`) ? t(`conflictReasons.${reason}` as never) : reason);
  return (
    <div className="flex flex-col gap-5">
      <ErrorBox error={error} />
      {can("exports.create") && (
        <Section title={t("exportsTitle")} description={t("exportsIntro")}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end gap-2">
              <Select compact className="w-48" aria-label={t("exportsTitle")} value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
                {(["pdf", "xlsx", "pptx"] as const).map((f) => <option key={f} value={f}>{t(`format.${f}`)}</option>)}
              </Select>
              <Select compact className="w-40" aria-label={tApp("language")} value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="pt">Português</option>
              </Select>
              <Button icon={FileDown} disabled={busy} onClick={() => void requestExport()}>{t("request")}</Button>
            </div>
            {!exportsList.data?.exports.length ? (
              <p className="text-sm text-muted">{t("noExports")}</p>
            ) : (
              <ul className="divide-y divide-line/70 rounded-lg border border-line">
                {exportsList.data.exports.map((row) => (
                  <li key={row.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1">
                      {row.fileName ?? t(`format.${row.format}`)} <span className="text-xs uppercase text-muted">· {row.language}</span>
                      <span className="block text-xs text-muted">{formatDateTime(row.createdAt, locale)}{row.error ? ` · ${row.error}` : ""}</span>
                    </span>
                    <StatusBadge status={row.status} />
                    {row.status === "done" && (
                      <a href={fileUrl(`/exports/${row.id}/file`)} className="flex items-center gap-1 text-primary hover:underline">
                        <Download size={14} aria-hidden /> {tApp("download")}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Section>
      )}
      {can("workbook.use") && (
        <Section title={t("workbookTitle")} description={t("workbookIntro")}>
          <div className="flex flex-col gap-4">
            <div>
              <a href={fileUrl(`/assessments/${assessment.id}/workbook`)}>
                <Button variant="secondary" icon={FileSpreadsheet}>{t("getWorkbook")}</Button>
              </a>
            </div>
            {assessment.status === "in-progress" && (
              <div className="flex flex-col gap-2 rounded-lg bg-subtle p-3">
                <label htmlFor="workbook-file" className="text-sm font-medium">{t("importWorkbook")}</label>
                <p className="text-sm text-muted">{t("importRule")}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <input id="workbook-file" ref={workbookInput} type="file" accept=".xlsx" className="text-sm" />
                  <Button icon={Upload} disabled={busy} onClick={() => void importWorkbook()}>{tApp("upload")}</Button>
                </div>
              </div>
            )}
            <h3 className="text-sm font-medium">{t("imports")}</h3>
            {!importsList.data?.imports.length ? (
              <p className="text-sm text-muted">{t("noImports")}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {importsList.data.imports.map((row) => (
                  <li key={row.id} className="rounded-lg border border-line p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1">{row.fileName} <span className="text-xs text-muted">· {formatDateTime(row.createdAt, locale)}</span></span>
                      <StatusBadge status={row.status} />
                    </div>
                    {row.status === "done" && row.summary && (
                      <div className="mt-2">
                        <p>
                          {t("summary", {
                            created: row.summary.created?.length ?? 0,
                            updated: row.summary.updated?.length ?? 0,
                            unchanged: row.summary.unchanged?.length ?? 0,
                            conflicts: row.summary.conflicts?.length ?? 0,
                          })}
                        </p>
                        {!!row.summary.conflicts?.length && (
                          <ul className="mt-1 text-xs text-muted">
                            {row.summary.conflicts.map((c) => <li key={c.criterionId}>{c.criterionId}: {conflictText(c.reason)}</li>)}
                          </ul>
                        )}
                      </div>
                    )}
                    {row.status === "failed" && (
                      <div className="mt-2">
                        <Notice tone="warn">
                          <ul className="list-disc pl-4">
                            {(row.summary?.faults ?? [row.error ?? ""]).map((f, i) => <li key={i}>{f}</li>)}
                          </ul>
                        </Notice>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Section>
      )}
    </div>
  );
}
