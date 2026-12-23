"use client";
import { AuditTable, auditRow } from "@/components/audit-table";
import { ErrorBox, Loading } from "@/components/common";
import { useAssessment } from "@/lib/assessment-context";
import { useCall } from "@/lib/use-api";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui";

/** The audit trail of this assessment: every change and every refusal. */
export default function ActivityPage() {
  const t = useTranslations("activity");
  const { assessment } = useAssessment();
  const audit = useCall("listAudit", { query: { assessmentId: assessment.id, limit: 500 } });
  if (audit.loading && !audit.data) return <Loading />;
  if (audit.error) return <ErrorBox error={audit.error} onRetry={audit.reload} />;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("pageTitle")} description={t("pageIntro")} />
      <AuditTable rows={(audit.data?.items ?? []).map(auditRow)} />
    </div>
  );
}
