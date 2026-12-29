"use client";

import { useTranslations } from "next-intl";

import Button from "@/components/ui/button";
import { ErrorLog, ReloadButton } from "@/components/ui/empty-uis";
import { PageHeader, SegmentedTabs } from "@/components/ui/screens-uis";
import { useAuthContext } from "@/context/auth-context";
import { TABS } from "@/mock";
import { Bot, KeyRound } from "lucide-react";

export default function LibraryPage() {
  const t = useTranslations("library");
  const tShell = useTranslations("shell");
  const tApp = useTranslations("app");
  const { can } = useAuthContext();

  const manage = can("library.manage");

  const tabs = TABS.filter((k) => k.value !== "check").map((k) => ({
    label: t(`tabs.${k.label}`),
    value: k.value,
  }));

  const activeTab = "version";

  if (!can("library.read")) return <ErrorLog error={tApp("noAccess")} />;
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("intro")}
        actions={
          <>
            {can("api_clients.manage") && (
              <Button href="/api-clients" variant="secondary" icon={KeyRound}>
                {tShell("crumbs.api-clients")}
              </Button>
            )}
            {can("settings.manage") && (
              <Button href="/ai" variant="secondary" icon={Bot}>
                {tShell("crumbs.ai")}
              </Button>
            )}
            {manage && <ReloadButton />}
          </>
        }
      />
      <div className="mb-5 overflow-x-auto">
        <SegmentedTabs
          options={tabs}
          basePath="/settings/library"
          activeTab={activeTab}
        />
      </div>
    </>
  );
}
