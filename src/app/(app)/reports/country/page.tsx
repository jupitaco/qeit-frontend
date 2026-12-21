"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Globe2 } from "lucide-react";
import { Badge, Button, EmptyState, Field, Input, PageHeader, Section } from "@/components/ui";
import { ErrorBox, Loading } from "@/components/common";
import { formatDecimal } from "@/lib/format";
import { useCall } from "@/lib/use-api";

/** The country view for one cycle: every assessment you may see, and the median level of each domain across them. */
export default function CountryReportPage() {
  const t = useTranslations("country");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const assessments = useCall("listAssessments", { query: { limit: 200 } });
  const cycles = [...new Set((assessments.data?.items ?? []).map((a) => a.cycleLabel).filter((c): c is string => Boolean(c)))].sort().reverse();
  const [input, setInput] = useState("");
  const [cycle, setCycle] = useState<string | null>(null);
  const report = useCall("getCountryReport", cycle ? { query: { cycle } } : null);
  return (
    <>
      <PageHeader title={t("title")} description={t("intro")} />
      <div className="flex flex-col gap-5">
        <Section>
          <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); if (input.trim()) setCycle(input.trim()); }}>
            <Field label={t("cycle")} htmlFor="country-cycle" hint={t("cycleHint")} className="flex-1">
              <Input id="country-cycle" list="country-cycles" value={input} onChange={(e) => setInput(e.target.value)} />
            </Field>
            <datalist id="country-cycles">{cycles.map((c) => <option key={c} value={c} />)}</datalist>
            <Button type="submit" disabled={!input.trim()}>{t("show")}</Button>
          </form>
          {cycles.length > 0 && (
            <p className="mt-2 flex flex-wrap items-center gap-1 text-xs text-muted">
              {t("known")}: {cycles.map((c) => <Button key={c} size="sm" variant="ghost" onClick={() => { setInput(c); setCycle(c); }}>{c}</Button>)}
            </p>
          )}
        </Section>
        {cycle === null ? (
          <EmptyState icon={Globe2} title={t("pick")} body={t("pickBody")} />
        ) : report.loading && !report.data ? (
          <Loading />
        ) : report.error ? (
          <ErrorBox error={report.error} onRetry={() => void report.reload()} />
        ) : report.data && (
          <>
            <Section title={t("domains", { cycle: report.data.cycle })} description={t("domainsIntro")}>
              {report.data.domains.length === 0 ? <p className="text-sm text-muted">{t("noData")}</p> : (
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-muted"><tr><th className="py-2 pr-3 font-medium">{t("domain")}</th><th className="py-2 font-medium">{t("median")}</th></tr></thead>
                  <tbody>{report.data.domains.map((d) => <tr key={d.code} className="border-t border-line/70"><td className="py-2 pr-3"><span className="font-medium">{d.code}</span> {d.name}</td><td className="py-2">{formatDecimal(d.medianLevel, locale, 1)}</td></tr>)}</tbody>
                </table>
              )}
            </Section>
            <Section title={t("assessments")}>
              {report.data.assessments.length === 0 ? <p className="text-sm text-muted">{t("noData")}</p> : (
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-muted"><tr><th className="py-2 pr-3 font-medium">{t("assessment")}</th><th className="py-2 pr-3 font-medium">{t("scope")}</th><th className="py-2 font-medium">{t("composite")}</th></tr></thead>
                  <tbody>
                    {report.data.assessments.map((a) => (
                      <tr key={a.assessmentId} className="border-t border-line/70">
                        <td className="py-2 pr-3">{a.title} {a.official ? <Badge tone="success">{t("official")}</Badge> : <Badge tone="amber">{tApp("unofficial")}</Badge>}</td>
                        <td className="py-2 pr-3">{t(`scopes.${a.scope}`)}</td>
                        <td className="py-2">{a.composite?.score ? `${formatDecimal(a.composite.score, locale)} ${a.composite.band ?? ""}` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Section>
          </>
        )}
      </div>
    </>
  );
}
