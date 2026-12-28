"use client";
import Button from "@/components/ui/button";
import { PageHeader } from "@/components/ui/screens-uis";
import { useAuthContext } from "@/context/auth-context";
import { partOfDay } from "@/utils/helpers";
import { ArrowUpRight, Download } from "lucide-react";
import { useTranslations } from "next-intl";

export default function HomeHeader({
  card,
}: {
  card: { title: string; status: string };
}) {
  const t = useTranslations("home");
  const ts = useTranslations("status");

  const { currentUser } = useAuthContext();
  const greeting = t(`greeting.${partOfDay()}`, {
    name: currentUser.user.name.split(/\s+/)[0] ?? currentUser.user.name,
  });

  return (
    <PageHeader
      title={greeting}
      // description={t("leadIntro", { title: card.title, status: ts(card.status).toLowerCase() })}
      actions={
        <>
          <Button variant="secondary" icon={Download}>
            {t("offline")}
          </Button>
          <Button icon={ArrowUpRight}>{t("openAssessment")}</Button>
        </>
      }
    />
  );
}
