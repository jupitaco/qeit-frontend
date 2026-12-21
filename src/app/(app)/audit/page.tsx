"use client";
import { useTranslations } from "next-intl";
import { AuditTable, auditRow } from "@/components/audit-table";
import { PageHeader } from "@/components/ui";
import { ErrorBox, Loading } from "@/components/common";
import { useCall } from "@/lib/use-api";

export default function AuditPage() {
  const t = useTranslations("audit");
  const audit = useCall("listAudit", { query: { limit: 500 } });
  return (
    <>
      <PageHeader title={t("title")} description={t("intro")} />
      {audit.loading && !audit.data ? <Loading /> : audit.error ? <ErrorBox error={audit.error} onRetry={audit.reload} /> : <AuditTable rows={(audit.data?.items ?? []).map(auditRow)} />}
    </>
  );
}
