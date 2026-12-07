"use client";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui";
import { ErrorBox, Loading } from "@/components/common";
import { AuditTable, type AuditRow } from "@/components/audit-table";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

export default function AuditPage() {
  const t = useTranslations("audit");
  const tApp = useTranslations("app");
  const { can } = useSession();
  const { data, error, loading, reload } = useApi<{ audit: AuditRow[] }>(can("audit.read-all") ? "/audit?limit=2000" : null);
  if (!can("audit.read-all")) return <ErrorBox error={tApp("noAccess")} />;
  return (
    <>
      <PageHeader title={t("title")} description={t("intro")} />
      {loading && !data ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : <AuditTable rows={data?.audit ?? []} />}
    </>
  );
}
