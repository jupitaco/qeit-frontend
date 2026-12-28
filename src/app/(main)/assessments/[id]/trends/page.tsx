"use client";
import { useLocale, useTranslations } from "next-intl";
import { Globe2, TrendingUp } from "lucide-react";
import { Badge, EmptyState, Section, PageHeader, ButtonLink } from "@/components/ui";
import { ErrorBox, Loading } from "@/components/common";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate, formatDecimal } from "@/lib/format";
import { useCall } from "@/lib/use-api";

/** Progress across cycles: earlier assessments of the same scope, and what is open for each dimension now. */
export default function TrendsPage() {
  const t = useTranslations("trends");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { assessment, library } = useAssessment();
  const history = useCall("getHistory", { params: { id: assessment.id } });
  if (history.loading && !history.data) return <Loading />;
  if (history.error) return <ErrorBox error={history.error} onRetry={() => void history.reload()} />;
  const h = history.data!;
  const dims = library.dimensions.map((d) => d.code);
  const name = (code: string) => library.dimensions.find((d) => d.code === code)?.name ?? "";
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("pageTitle")} description={t("pageIntro")} actions={<ButtonLink href="/reports/country" variant="secondary" icon={Globe2}>{t("countryReport")}</ButtonLink>} />
      <Section title={t("pointsTitle")} description={t("pointsIntro")}>
        {h.points.length === 0 ? (
          <EmptyState icon={TrendingUp} title={t("noPoints")} body={t("noPointsBody")} />
        ) : (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("pointsTitle")}>
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">{t("cycle")}</th>
                  <th className="py-2 pr-3 font-medium">{t("closed")}</th>
                  <th className="py-2 pr-3 font-medium">{t("composite")}</th>
                  <th className="py-2 pr-3 font-medium">{t("coverage")}</th>
                  {dims.map((d) => <th key={d} className="py-2 pr-3 font-medium" title={name(d)}>{d}</th>)}
                </tr>
              </thead>
              <tbody>
                {h.points.map((p) => (
                  <tr key={p.assessmentId} className={`border-t border-line/70 ${p.assessmentId === assessment.id ? "bg-primary-soft" : ""}`}>
                    <td className="py-2 pr-3">
                      <span className="font-medium">{p.cycleLabel ?? p.title}</span>
                      <span className="ml-1">
                        {p.kind === "interim" && <Badge tone="neutral">{t("interim")}</Badge>} {p.official ? <Badge tone="success">{t("official")}</Badge> : <Badge tone="amber">{tApp("unofficial")}</Badge>}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{p.closedAt ? formatDate(p.closedAt, locale) : "—"}</td>
                    <td className="py-2 pr-3 font-medium">{p.composite?.score ? `${formatDecimal(p.composite.score, locale)} ${p.composite.band ?? ""}` : "—"}</td>
                    <td className="py-2 pr-3">{p.composite ? `${p.composite.coverage.rated}/${p.composite.coverage.total}` : "—"}</td>
                    {dims.map((d) => <td key={d} className="py-2 pr-3">{formatDecimal(p.levels[d] ?? null, locale, 1)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
      <Section title={t("forwardTitle")} description={t("forwardIntro")}>
        {h.forward.length === 0 ? (
          <p className="text-sm text-muted">{t("noForward")}</p>
        ) : (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("forwardTitle")}>
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">{t("dimension")}</th>
                  <th className="py-2 pr-3 font-medium">{t("currentLevel")}</th>
                  <th className="py-2 pr-3 font-medium">{t("openActions")}</th>
                  <th className="py-2 font-medium">{t("nextTarget")}</th>
                </tr>
              </thead>
              <tbody>
                {h.forward.map((f) => (
                  <tr key={f.dimensionCode} className="border-t border-line/70">
                    <td className="py-2 pr-3"><span className="font-medium">{f.dimensionCode}</span> {name(f.dimensionCode)}</td>
                    <td className="py-2 pr-3">{formatDecimal(f.currentLevel, locale, 1)}</td>
                    <td className="py-2 pr-3">{f.openActions}</td>
                    <td className="py-2">{f.nextTargetDate ? formatDate(f.nextTargetDate, locale) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
