"use client";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ClipboardList, Plus } from "lucide-react";
import { Button, EmptyState, PageHeader, ProgressBar } from "@/components/ui";
import { ErrorBox, Loading, StatusBadge } from "@/components/common";
import type { Assessment } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

export default function AssessmentsPage() {
  const t = useTranslations("assessments");
  const locale = useLocale();
  const { can } = useSession();
  const { data, error, loading, reload } = useApi<{ assessments: Assessment[] }>("/assessments");
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("intro")}
        actions={can("assessments.create") && <Link href="/assessments/new"><Button icon={Plus}>{t("new")}</Button></Link>}
      />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data?.assessments.length ? (
        <EmptyState icon={ClipboardList} title={t("empty")} body={t("intro")} />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-control)] border border-line bg-white">
          <table className="stack-mobile w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="px-4 py-3 font-normal">{t("titleField")}</th>
                <th className="px-4 py-3 font-normal">{t("type")}</th>
                <th className="px-4 py-3 font-normal">{t("library")}</th>
                <th className="px-4 py-3 font-normal">{t("period")}</th>
                {can("entries.read") && <th className="px-4 py-3 font-normal">{t("progress")}</th>}
                <th className="px-4 py-3 font-normal">{t("status")}</th>
              </tr>
            </thead>
            <tbody>
              {data.assessments.map((a) => (
                <tr key={a.id} className="border-b border-line/70 last:border-0">
                  <td className="px-4 py-3" data-label={t("titleField")}>
                    <Link href={`/assessments/${a.id}`} className="font-medium text-primary hover:underline">{a.title}</Link>
                  </td>
                  <td className="px-4 py-3" data-label={t("type")}>{a.cycleType === "full" ? t("full") : t("interim")}</td>
                  <td className="px-4 py-3" data-label={t("library")}>{a.libraryVersion}</td>
                  <td className="px-4 py-3 text-muted" data-label={t("period")}>{formatDate(a.startDate, locale)} – {formatDate(a.endDate, locale)}</td>
                  {can("entries.read") && (
                    <td className="w-48 px-4 py-3" data-label={t("progress")}>
                      <ProgressBar value={(a.progress.approved / Math.max(1, a.progress.asked)) * 100} />
                      <p className="mt-1 text-xs text-muted">{a.progress.approved} / {a.progress.asked}</p>
                    </td>
                  )}
                  <td className="px-4 py-3" data-label={t("status")}><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
