"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/screens-uis";
import { Bot, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";

export const WorkspaceHeader = () => {
  const tShell = useTranslations("shell");
  const t = useTranslations("settings");

  return (
    <PageHeader
      title={t("title")}
      description={t("intro")}
      actions={
        <>
          <Button href="/ai" variant="secondary" icon={Bot}>
            {tShell("crumbs.ai")}
          </Button>
          <Button href="/audit" variant="secondary" icon={ShieldCheck}>
            {tShell("crumbs.audit")}
          </Button>
        </>
      }
    />
  );
};
