"use client";
import { useTranslations } from "next-intl";
import { Section } from "@/components/ui";
import { ErrorBox, Loading } from "@/components/common";
import { AuditTable, type AuditRow } from "@/components/audit-table";
import { useAssessment } from "@/lib/assessment-context";
import { useApi } from "@/lib/use-api";

export default function ActivityPage() {
  const t = useTranslations("activity");
  const { assessment } = useAssessment();
  const { data, error, loading, reload } = useApi<{ audit: AuditRow[] }>(`/assessments/${assessment.id}/audit?limit=1000`);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <Section title={t("title")}>
      <AuditTable rows={data?.audit ?? []} />
    </Section>
  );
}
