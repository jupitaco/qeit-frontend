"use client";
import { useTranslations } from "next-intl";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button, ButtonLink, EmptyState } from "@/components/ui";

/** Something went wrong (System states): the page failed, the rest of QEIT still works; nothing is shown from the error itself. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("states");
  return (
    <EmptyState
      icon={TriangleAlert}
      heading="h1"
      title={t("errorTitle")}
      body={t("errorBody")}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <ButtonLink href="/" variant="secondary">
            {t("toOverview")}
          </ButtonLink>
          <Button icon={RotateCcw} onClick={() => retry()}>
            {t("retry")}
          </Button>
        </div>
      }
    />
  );
}
