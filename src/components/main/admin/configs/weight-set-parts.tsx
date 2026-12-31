import { Section } from "@/components/ui/screens-uis";
import { StatusBadge } from "@/components/ui/table-component/table-pills";
import { WeightSetType } from "@/types/admin";
import { formatDecimal } from "@/utils/helpers";
import { useLocale, useTranslations } from "next-intl";

export const RenderWeightSet = ({ weights }: { weights: WeightSetType[] }) => {
  const t = useTranslations("library");
  const locale = useLocale();

  return (
    <Section title={t("tabs.weights")} description={t("weightsIntro")}>
      <ul className="flex flex-col divide-y divide-line/70">
        {weights.map((w) => (
          <li key={w.id} className="py-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-medium">
                {w.key} {w.version}
              </span>
              {w.isDefault && (
                <StatusBadge status="default" value={t("default")} />
              )}
              <span className="text-muted">· {w.libraryKey}</span>
            </div>
            {w.description && <p className="text-muted">{w.description}</p>}
            <p className="mt-1 text-xs text-muted">
              {Object.entries(w.weights)
                .map(([k, v]) => `${k} ${formatDecimal(v, locale, 4)}`)
                .join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
};
