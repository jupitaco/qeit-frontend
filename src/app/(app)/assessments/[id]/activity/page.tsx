"use client";
import { AuditTable, auditRow } from "@/components/audit-table";
import { ErrorBox, Loading } from "@/components/common";
import { useAssessment } from "@/lib/assessment-context";
import { useCall } from "@/lib/use-api";

/** The audit trail of this assessment: every change and every refusal. */
export default function ActivityPage() {
  const { assessment } = useAssessment();
  const audit = useCall("listAudit", { query: { assessmentId: assessment.id, limit: 500 } });
  if (audit.loading && !audit.data) return <Loading />;
  if (audit.error) return <ErrorBox error={audit.error} onRetry={audit.reload} />;
  return <AuditTable rows={(audit.data?.items ?? []).map(auditRow)} />;
}
