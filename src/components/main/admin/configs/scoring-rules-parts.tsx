"use client";
import { ErrorBox } from "@/components/ui/empty-uis";
import { Section } from "@/components/ui/screens-uis";
import { StatusBadge } from "@/components/ui/table-component/table-pills";
import { ScoringRulesType } from "@/types/admin";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

export const RenderScoringRules = ({
  rules,
}: {
  rules: ScoringRulesType[];
}) => {
  const { refresh } = useRouter();
  const t = useTranslations("library");

  if (!rules) {
    return (
      <ErrorBox
        message={t("errorLoadingVersionDetails")}
        onRetry={() => refresh()}
      />
    );
  }

  return (
    <Section title={t("tabs.scoring")} description={t("scoringIntro")}>
      <ul className="flex flex-col divide-y divide-line/70">
        {rules.map((c) => (
          <li key={c.id} className="py-3 text-sm">
            <p className="font-medium">
              {c.key} {c.version}{" "}
              {c.isDefault && (
                <StatusBadge status="default" value={t("default")} />
              )}{" "}
              <StatusBadge
                status={c.status}
                value={t(`configStatus.${c.status}`)}
              />
            </p>
            {c.description && <p className="text-muted">{c.description}</p>}
            <details className="mt-1">
              <summary className="cursor-pointer text-xs font-medium">
                {t("settings")}
              </summary>
              <pre className="mt-1 max-h-80 overflow-auto xcustom-scrollbar rounded-lg bg-subtle p-2 text-xs">
                {JSON.stringify(c.config, null, 2)}
              </pre>
            </details>
          </li>
        ))}
      </ul>
    </Section>
  );
};
