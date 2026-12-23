"use client";
import { useTranslations } from "next-intl";
import { Home } from "lucide-react";
import { AuthFrame } from "@/components/auth-frame";
import { ButtonLink } from "@/components/ui";

/** Page not found (System states): what happened, and one way back. */
export default function NotFound() {
  const t = useTranslations("states");
  return (
    <AuthFrame title={t("notFoundTitle")} intro={t("notFoundBody")}>
      <ButtonLink href="/" size="lg" block icon={Home}>
        {t("toOverview")}
      </ButtonLink>
    </AuthFrame>
  );
}
