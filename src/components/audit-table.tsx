"use client";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Input } from "./ui";
import { formatDateTime } from "@/lib/format";

export type AuditRow = { id: number | string; at: string; actorLabel: string | null; action: string; targetType: string | null; targetId: string | null; assessmentId: string | null; detail: unknown };

/** The audit trail, read only, with a text filter (FR-QEIT-15, DR-QEIT-03). */
export function AuditTable({ rows }: { rows: AuditRow[] }) {
  const t = useTranslations("activity");
  const ta = useTranslations("audit");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => `${r.action} ${r.actorLabel ?? ""} ${r.assessmentId ?? ""} ${JSON.stringify(r.detail ?? "")}`.toLowerCase().includes(q));
  }, [rows, query]);
  return (
    <div className="flex flex-col gap-3">
      <Input compact icon={Search} aria-label={ta("filter")} placeholder={ta("filterPlaceholder")} value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-md" />
      {shown.length === 0 ? (
        <p className="text-sm text-muted">{t("empty")}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="stack-mobile w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="px-3 py-2 font-normal">{t("when")}</th>
                <th className="px-3 py-2 font-normal">{t("who")}</th>
                <th className="px-3 py-2 font-normal">{t("what")}</th>
                <th className="px-3 py-2 font-normal">{t("detail")}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-line/70 align-top last:border-0">
                  <td className="whitespace-nowrap px-3 py-2 text-muted" data-label={t("when")}>{formatDateTime(r.at, locale)}</td>
                  <td className="px-3 py-2" data-label={t("who")}>{r.actorLabel ?? "QEIT"}</td>
                  <td className="px-3 py-2 font-mono text-xs" data-label={t("what")}>{r.action}</td>
                  <td className="max-w-md break-words px-3 py-2 text-xs text-muted" data-label={t("detail")}>
                    {r.detail && Object.keys(r.detail as object).length ? JSON.stringify(r.detail) : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
