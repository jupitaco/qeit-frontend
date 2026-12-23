"use client";
import { Settings } from "lucide-react";
import { useTranslations } from "next-intl";
import { AuditTable, auditRow } from "@/components/audit-table";
import { PageHeader, ButtonLink } from "@/components/ui";
import { ErrorBox, Loading } from "@/components/common";
import { useCall } from "@/lib/use-api";
import { useSession } from "@/lib/session";

export default function AuditPage() {
  const t = useTranslations("audit");
  const tShell = useTranslations("shell");
  const { can } = useSession();
  const audit = useCall("listAudit", { query: { limit: 500 } });
  return (
    <>
      <PageHeader title={t("title")} description={t("intro")} actions={can("settings.manage") ? <ButtonLink href="/settings" variant="secondary" icon={Settings}>{tShell("crumbs.settings")}</ButtonLink> : undefined} />
      {audit.loading && !audit.data ? <Loading /> : audit.error ? <ErrorBox error={audit.error} onRetry={audit.reload} /> : <AuditTable rows={(audit.data?.items ?? []).map(auditRow)} />}
    </>
  );
}
