"use client";
import { ErrorBox } from "@/components/ui/empty-uis";
import { Section } from "@/components/ui/screens-uis";
import { PrincipleType } from "@/types/admin";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

export const RenderPrincinples = ({
  principles,
}: {
  principles: PrincipleType[];
}) => {
  const { refresh } = useRouter();

  const t = useTranslations("library");

  if (!principles) {
    return (
      <ErrorBox
        message={t("errorLoadingVersionDetails")}
        onRetry={() => refresh()}
      />
    );
  }

  return (
    <Section title={t("tabs.principles")} description={t("principlesIntro")}>
      <div className="flex flex-col gap-2">
        {principles.map((p) => (
          <details key={p.number}>
            <summary className="cursor-pointer text-sm font-medium">
              {p.number}. {p.label}{" "}
              <span className="text-muted">({p.statements.length})</span>
            </summary>
            <ul className="mt-1 flex flex-col gap-1 pl-4 text-sm">
              {p.statements.map((s) => (
                <li key={s.code}>
                  <span className="font-medium">{s.code}</span> {s.statement}
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </Section>
  );
};
