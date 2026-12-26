"use client";
import { formatDateTime } from "@/lib/format";
import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Input } from "./ui";

import type { AuditEntry } from "@/lib/types";

export type AuditRow = {
  id: number | string;
  at: string;
  actorLabel: string | null;
  action: string;
  outcome: string;
  reason: string | null;
  assessmentId: string | null;
  detail: unknown;
};

export const auditRow = (e: AuditEntry): AuditRow => ({
  id: e.id,
  at: e.at,
  actorLabel: e.actor.name,
  action: e.action,
  outcome: e.outcome,
  reason: e.reason,
  assessmentId: e.assessmentId,
  detail: e.after ?? e.before,
});

/** One audit entry in words, for Recent activity: "Submitted an answer for review · 1.1-C01". Unknown actions show their code. */
export function useActivityLabel() {
  const t = useTranslations("activity");
  return (e: Pick<AuditEntry, "action" | "entityId" | "outcome">) => {
    const key = `actions.${e.action.replace(/\./g, "_")}`;
    const words = t.has(key) ? t(key) : e.action;
    // Show what was changed when it reads well (a criterion code), not when it is an internal id.
    const what =
      e.entityId && /^[0-9]+(\.[0-9]+)?-C[0-9]+$/.test(e.entityId)
        ? ` · ${e.entityId}`
        : "";
    return `${words}${what}${e.outcome === "refused" ? ` (${t("refused")})` : ""}`;
  };
}

/** The audit trail, read only, with a text filter (FR-QEIT-15, DR-QEIT-03). */
export function AuditTable({ rows }: { rows: AuditRow[] }) {
  const t = useTranslations("activity");
  const ta = useTranslations("audit");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.action} ${r.actorLabel ?? ""} ${r.assessmentId ?? ""} ${JSON.stringify(r.detail ?? "")}`
        .toLowerCase()
        .includes(q),
    );
  }, [rows, query]);
  return (
    <div className="flex flex-col gap-3">
      <Input
        compact
        icon={Search}
        aria-label={ta("filter")}
        placeholder={ta("filterPlaceholder")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-md"
      />
      {shown.length === 0 ? (
        <p className="text-sm text-muted">{t("empty")}</p>
      ) : (
        <div
          className="overflow-x-auto rounded-[var(--radius-control)] border border-line bg-white"
          tabIndex={0}
        >
          <table className="qt stack-mobile min-w-[760px]">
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
                <tr
                  key={r.id}
                  className="border-b border-line/70 align-top last:border-0"
                >
                  <td
                    className="whitespace-nowrap px-3 py-2 text-muted"
                    data-label={t("when")}
                  >
                    {formatDateTime(r.at, locale)}
                  </td>
                  <td className="px-3 py-2" data-label={t("who")}>
                    {r.actorLabel ?? "QEIT"}
                  </td>
                  <td
                    className="px-3 py-2 font-mono text-xs"
                    data-label={t("what")}
                  >
                    {r.action}
                    {r.outcome !== "ok" && (
                      <span className="ml-1 rounded bg-danger-50 px-1 text-danger">
                        {r.outcome}
                        {r.reason ? `: ${r.reason}` : ""}
                      </span>
                    )}
                  </td>
                  <td
                    className="max-w-md break-words px-3 py-2 text-xs text-muted"
                    data-label={t("detail")}
                  >
                    {r.detail && Object.keys(r.detail as object).length
                      ? JSON.stringify(r.detail)
                      : ""}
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
