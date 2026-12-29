"use client";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/screens-uis";
import { Building2, UserPlus, UsersIcon } from "lucide-react";
import { useTranslations } from "next-intl";

export const TeamsHeader = ({ part }: { part: "users" | "institutions" }) => {
  const t = useTranslations("people");

  return (
    <PageHeader
      title={part === "users" ? t("usersTitle") : t("institutions")}
      // description={part === "users" ? t("usersIntro", { count: users.data?.items.length ?? 0 }) : t("institutionsIntro")}
      actions={
        part === "users" ? (
          <>
            <Button href="/institutions" variant="secondary" icon={Building2}>
              {t("institutions")}
            </Button>
            <Button icon={UserPlus}>{t("createUser")}</Button>
          </>
        ) : (
          <Button href="/people" variant="secondary" icon={UsersIcon}>
            {t("usersTitle")}
          </Button>
        )
      }
    />
  );
};
