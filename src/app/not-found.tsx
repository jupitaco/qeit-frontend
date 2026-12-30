"use client";
import { AuthFrame } from "@/components/auth/auth-frame";
import Button from "@/components/ui/button";
import { Home } from "lucide-react";
import { useTranslations } from "next-intl";

/** Page not found (System states): what happened, and one way back. */
export default function NotFound() {
  const t = useTranslations("states");
  return (
    <AuthFrame title={t("notFoundTitle")} intro={t("notFoundBody")}>
      <Button href="/dashboard" size="lg" block icon={Home}>
        {t("toOverview")}
      </Button>
    </AuthFrame>
  );
}
