"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Copy } from "lucide-react";
import { Badge, Button, ButtonLink, PageHeader, Section } from "@/components/ui";
import { BandBadge, ErrorBox, LevelBadge, PageSkeleton } from "@/components/common";
import { useAssessment } from "@/lib/assessment-context";
import { formatDecimal } from "@/lib/format";
import { useCall } from "@/lib/use-api";

/** Executive summary (Figma "Executive summary"): GET /assessments/:id/summary, in plain language (US-066). */
export default function SummaryPage() {
  const t = useTranslations("summaryPage");
  const th = useTranslations("home");
  const tr = useTranslations("results");
  const locale = useLocale();
  const { assessment, lang } = useAssessment();
  const summary = useCall("getSummary", { params: { id: assessment.id }, query: { lang } });
  const [copied, setCopied] = useState(false);
  if (summary.loading && !summary.data) return <PageSkeleton />;
  if (summary.error) return <ErrorBox error={summary.error} onRetry={summary.reload} />;
  const s = summary.data!;
  const self = assessment.mode === "self_assessment";
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={th("execSummary")}
        description={`${s.assessment.title} · ${s.officialLabel}`}
        actions={
          <>
            <Button variant="secondary" icon={Copy} onClick={() => void navigator.clipboard.writeText(s.sharingText).then(() => setCopied(true))}>
              {copied ? t("copied") : t("copy")}
            </Button>
            <ButtonLink href={`/assessments/${assessment.id}/results`} icon={ArrowUpRight}>
              {t("openResults")}
            </ButtonLink>
          </>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section title={th("gapsTitle")} description={th("gapsIntro")}>
            {s.topGaps.length ? (
              <ol className="flex flex-col divide-y divide-line">
                {s.topGaps.map((g) => (
                  <li key={g.rank} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded bg-iqas-amber text-xs font-medium text-iqas-deep">{g.rank}</span>
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-sm leading-6 text-ink">{g.plainText}</span>
                      {g.principles.length > 0 && <span className="text-xs text-muted">{g.principles.join(" · ")}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted">{tr("noPriorities")}</p>
            )}
          </Section>
          <Section title={th("profileTitle")} description={s.questions.ratingProfile} action={s.official ? <Badge tone="success">{th("official")}</Badge> : <Badge tone="amber">{th("unofficial")}</Badge>} bodyClassName="p-0">
            <ul>
              {s.profile.map((row) => (
                <li key={row.dimensionCode} className="flex items-center gap-4 border-b border-line px-4 py-2.5 last:border-0">
                  <span className="w-12 shrink-0 font-mono text-xs text-muted">{row.dimensionCode}</span>
                  <span className="min-w-0 flex-1 text-sm leading-5 text-ink">{row.name}</span>
                  <LevelBadge level={row.level} label={row.label} />
                </li>
              ))}
            </ul>
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Section title={th("compositeTitle")} description={s.questions.composite}>
            {!self && s.composite?.score ? (
              <div className="flex flex-col gap-2">
                <p className="flex items-center gap-3">
                  <span className="text-5xl font-semibold leading-none tracking-tight text-ink">{formatDecimal(s.composite.score, locale, 1)}</span>
                  <BandBadge band={s.composite.band} />
                </p>
                <p className="text-xs leading-4 text-muted">{th("compositeRated", { rated: s.composite.coverage.rated, total: s.composite.coverage.total })}</p>
              </div>
            ) : (
              <p className="text-sm text-muted">{self ? tr("selfNoComposite") : tr("noComposite")}</p>
            )}
          </Section>
          <Section title={t("plain")} description={t("plainIntro")}>
            <p className="whitespace-pre-line rounded-[var(--radius-control)] border border-line bg-subtle p-3 text-sm leading-6 text-ink">{s.sharingText}</p>
          </Section>
          <p className="text-xs text-muted">{t("provenance", { library: s.provenance.libraryVersion, weights: s.provenance.weightSet, scoring: s.provenance.scoringConfig })}</p>
        </div>
      </div>
    </div>
  );
}
