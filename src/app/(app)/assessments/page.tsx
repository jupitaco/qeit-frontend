"use client";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ClipboardList, Plus } from "lucide-react";
import { Badge, Button, EmptyState, PageHeader } from "@/components/ui";
import { ErrorBox, Loading, StatusBadge } from "@/components/common";
import { formatDate } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import { useSession } from "@/lib/session";

export default function AssessmentsPage() {
  const t = useTranslations("assessments");
  const roles = useTranslations("roles");
  const locale = useLocale();
  const { me } = useSession();
  const { data, error, loading, reload } = useCall("listAssessments", { query: { limit: 200 } });
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("intro")}
        actions={me?.user.canLead && <Link href="/assessments/new"><Button icon={Plus}>{t("new")}</Button></Link>}
      />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : !data?.items.length ? (
        <EmptyState icon={ClipboardList} title={t("empty")} body={t("intro")} />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-control)] border border-line bg-white">
          <table className="stack-mobile w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="px-4 py-3 font-normal">{t("titleField")}</th>
                <th className="px-4 py-3 font-normal">{t("type")}</th>
                <th className="px-4 py-3 font-normal">{t("library")}</th>
                <th className="px-4 py-3 font-normal">{t("period")}</th>
                <th className="px-4 py-3 font-normal">{t("yourRoles")}</th>
                <th className="px-4 py-3 font-normal">{t("status")}</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.id} className="border-b border-line/70 last:border-0">
                  <td className="px-4 py-3" data-label={t("titleField")}>
                    <Link href={`/assessments/${a.id}`} className="font-medium text-primary hover:underline">{a.title}</Link>
                    {a.cycleLabel && <span className="block text-xs text-muted">{a.cycleLabel}</span>}
                  </td>
                  <td className="px-4 py-3" data-label={t("type")}>
                    {a.kind === "interim" ? t("interim") : t("full")}
                    {a.mode === "self_assessment" && <span className="block text-xs text-muted">{t("selfAssessment")}</span>}
                  </td>
                  <td className="px-4 py-3" data-label={t("library")}>
                    {a.libraryVersion.key}@{a.libraryVersion.version}
                    {a.libraryVersion.label && <Badge tone="amber" className="ml-2">DEMO</Badge>}
                  </td>
                  <td className="px-4 py-3 text-muted" data-label={t("period")}>{formatDate(a.startDate, locale)} – {formatDate(a.endDate, locale)}</td>
                  <td className="px-4 py-3 text-xs" data-label={t("yourRoles")}>{a.myRoles.map((r) => roles(r)).join(", ") || "—"}</td>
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
