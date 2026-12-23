"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, BadgeCheck, CheckCircle2, CircleAlert, Copy, Download, FileText } from "lucide-react";
import { Badge, Button, ButtonLink, PageHeader, ProgressBar, Section } from "@/components/ui";
import { BandBadge, ErrorBox, LevelBadge, Notice, PageSkeleton } from "@/components/common";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate, formatDecimal, num } from "@/lib/format";
import { ratingSummary } from "@/lib/statement";
import { useCall } from "@/lib/use-api";
import { Corrections, Findings, LiveTrace, ManualGates, Snapshots } from "@/components/results-more";
import { Conclusions } from "@/components/conclusions";
import { EVIDENCE_CLASSES, type RatingTrace } from "@/lib/types";

const MIX_COLOURS = ["#8e9bc4", "#6876a8", "#2f3f7a", "#172861", "#dee0e5"];

/**
 * Results: the composite and the rating profile together (AC-QEIT-65), domains, dimensions with their rule trace,
 * the priority map, evidence gaps, and the root-cause hypotheses and ecosystem conclusion (log #28).
 */
export default function ResultsPage() {
  const t = useTranslations("results");
  const ts = useTranslations("statement");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { assessment, library, result: score, can, lang } = useAssessment();
  const full = can("results.read_full");
  const report = useCall("getReport", full ? { params: { id: assessment.id }, query: { lang } } : null);
  const summary = useCall("getSummary", { params: { id: assessment.id }, query: { lang } });
  const [copied, setCopied] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const te = useTranslations("entry");
  const tcl = useTranslations("classes");
  if (summary.loading && !summary.data) return <PageSkeleton />;
  const composite = report.data?.composite ?? summary.data?.composite ?? score?.composite ?? null;
  const dims = report.data?.ratingProfile ?? library.dimensions.map((d) => ({ dimensionCode: d.code, domainCode: d.domain, name: d.name, principles: d.principleLabels, rating: score?.dimensions[d.code], evidenceClassCounts: score?.dimensions[d.code]?.evidenceClassCounts ?? {} }));
  const domains = report.data?.domains ?? library.domains.map((d) => ({ code: d.code, name: d.name, rating: score?.domains[d.code] }));
  const self = assessment.mode === "self_assessment";
  const official = summary.data?.official ?? assessment.official;
  const dimTraces = Object.values(score?.dimensions ?? {});
  const gates = new Map<string, { met: boolean; applied: boolean }>();
  const flags = new Map<string, { applied: boolean; capLevel?: number }>();
  for (const d of dimTraces) {
    for (const g of d.gates) gates.set(g.id, { met: (gates.get(g.id)?.met ?? true) && g.met, applied: (gates.get(g.id)?.applied ?? false) || g.applied });
    for (const f of d.redFlags) if (f.applied) flags.set(f.id, { applied: true, capLevel: f.capLevel });
  }
  const gatesMet = [...gates.values()].filter((g) => g.met).length;
  const mix: Record<string, number> = {};
  for (const d of dimTraces) for (const [cls, n] of Object.entries(d.evidenceClassCounts)) mix[cls] = (mix[cls] ?? 0) + n;
  const mixTotal = Object.values(mix).reduce((n, v) => n + v, 0);
  const shownDims = showAll ? dims : dims.slice(0, 6);
  const description = [official ? t("officialLine") : t("unofficialLine"), assessment.signoff ? t("signedLine", { name: assessment.signoff.signedBy.name, date: formatDate(assessment.signoff.at, locale) }) : null].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t("pageTitle", { title: assessment.title })}
        description={description}
        actions={
          <>
            {full && (
              <ButtonLink href={`/assessments/${assessment.id}/reports`} variant="secondary" icon={Download}>
                {t("reportsExports")}
              </ButtonLink>
            )}
            <ButtonLink href={`/assessments/${assessment.id}/summary`} icon={FileText}>
              {t("execSummary")}
            </ButtonLink>
          </>
        }
      />
      {report.error && report.error.code !== "profile_and_composite_together" && <ErrorBox error={report.error} onRetry={report.reload} />}
      {report.error?.code === "profile_and_composite_together" && <Notice>{t("notYet")}</Notice>}
      {!assessment.comparable && <Notice tone="warn">{t("notComparable")}</Notice>}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section
            title={t("profileTitle")}
            description={summary.data?.questions.ratingProfile ?? t("profileQuestion")}
            action={official ? <Badge tone="success">{t("official")}</Badge> : <Badge tone="amber">{t("unofficial")}</Badge>}
            bodyClassName="p-0"
          >
            <ul>
              {domains.map((d) => (
                <li key={d.code} className="flex items-center gap-4 border-b border-line px-4 py-2.5 last:border-0">
                  <span className="w-12 shrink-0 font-mono text-xs text-muted">{library.domains.find((x) => x.code === d.code)?.abbr || d.code}</span>
                  <span className="min-w-0 flex-1 text-sm leading-5 text-ink">{d.name}</span>
                  <span className="hidden w-[100px] shrink-0 sm:block">
                    <ProgressBar value={d.rating?.level ? ((num(d.rating.level) ?? 0) / 5) * 100 : 0} />
                  </span>
                  <span className="w-[150px] shrink-0 text-right">{d.rating?.level ? <LevelBadge level={d.rating.level} label={d.rating.label} /> : <span className="text-xs text-muted">{t("notRated")}</span>}</span>
                </li>
              ))}
            </ul>
          </Section>

          {full && (
            <Section
              title={t("dimensions")}
              description={t("dimensionsIntro")}
              action={
                dims.length > 6 ? (
                  <Button size="sm" variant="secondary" onClick={() => setShowAll((v) => !v)}>
                    {showAll ? t("showFewer") : t("seeAll", { count: dims.length })}
                  </Button>
                ) : undefined
              }
              bodyClassName="p-0"
            >
              <div className="overflow-x-auto" tabIndex={0}>
                <table className="qt stack-mobile min-w-[760px]">
                  <thead>
                    <tr>
                      <th>{t("code")}</th>
                      <th>{t("dimension")}</th>
                      <th>{t("level")}</th>
                      <th>{t("score")}</th>
                      <th>{t("confidence")}</th>
                      <th>{t("rules")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownDims.map((p) => (
                      <tr key={p.dimensionCode}>
                        <td data-label={t("code")} className="whitespace-nowrap font-mono text-xs font-medium">{p.dimensionCode}</td>
                        <td data-label={t("dimension")}>
                          {p.name}
                          {p.rating && <span className="block text-xs text-muted">{ratingSummary(ts, locale, p.rating, "dimension")}</span>}
                        </td>
                        <td data-label={t("level")}>{p.rating?.level ? <LevelBadge level={p.rating.level} label={p.rating.label} /> : <span className="text-xs text-muted">{t("notRated")}</span>}</td>
                        <td data-label={t("score")} className="whitespace-nowrap font-mono text-xs font-medium">{p.rating?.score ? formatDecimal(p.rating.score, locale) : "—"}</td>
                        <td data-label={t("confidence")} className="whitespace-nowrap">{p.rating?.confidence ? `${p.rating.confidence} · ${te(`gradeWords.${p.rating.confidence}`)}` : "—"}</td>
                        <td data-label={t("rules")}>
                          <Rules rating={p.rating} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          {full && <Conclusions />}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Section title={self ? t("selfProfile") : t("composite")} description={summary.data?.questions.composite ?? t("compositeQuestion")}>
            {self ? (
              <p className="text-sm text-muted">{t("selfNoComposite")}</p>
            ) : composite?.score ? (
              <div className="flex flex-col gap-2">
                <p className="flex items-center gap-3">
                  <span className="text-5xl font-semibold leading-none tracking-tight text-ink">{formatDecimal(composite.score, locale, 1)}</span>
                  <BandBadge band={composite.band} />
                </p>
                <p className="text-xs leading-4 text-muted">{t("coverage", { rated: composite.coverage.rated, total: composite.coverage.total })}</p>
                {composite.notRated === "zero" && <p className="text-xs leading-4 text-muted">{t("notRatedZero")}</p>}
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  {official ? <BadgeCheck size={14} aria-hidden /> : <CircleAlert size={14} aria-hidden />}
                  {summary.data?.officialLabel ?? (official ? tApp("official") : tApp("unofficial"))}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted">{t("noComposite")}</p>
            )}
          </Section>

          {full && dimTraces.length > 0 && (
            <Section title={t("gatesTitle")} bodyClassName="p-0">
              <ul className="py-1.5">
                <li className="flex items-center gap-3 px-4 py-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-subtle text-ink"><CheckCircle2 size={16} aria-hidden /></span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm leading-5 text-ink">{t("gatesMet", { met: gatesMet, total: gates.size })}</span>
                    <span className="truncate text-xs leading-4 text-muted">{[...gates.keys()].join(", ") || "—"}</span>
                  </span>
                </li>
                <li className="flex items-center gap-3 px-4 py-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-subtle text-ink"><AlertTriangle size={16} aria-hidden /></span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm leading-5 text-ink">{t("flagsRaised", { count: flags.size })}</span>
                    <span className="truncate text-xs leading-4 text-muted">{[...flags.entries()].map(([id, f]) => (f.capLevel ? `${id} · ${t("capsAt", { level: f.capLevel })}` : id)).join(", ") || "—"}</span>
                  </span>
                </li>
              </ul>
            </Section>
          )}

          {full && mixTotal > 0 && (
            <Section title={t("mixTitle")} description={t("mixIntro")}>
              <div className="flex flex-col gap-3">
                <div className="flex h-1.5 gap-0.5" aria-hidden>
                  {EVIDENCE_CLASSES.filter((c) => mix[c]).map((c, i) => (
                    <span key={c} className="h-full rounded-full" style={{ flexGrow: mix[c], backgroundColor: MIX_COLOURS[i % MIX_COLOURS.length] }} />
                  ))}
                </div>
                <ul className="flex flex-col gap-2">
                  {EVIDENCE_CLASSES.filter((c) => mix[c]).map((c, i) => (
                    <li key={c} className="flex items-center gap-2 text-sm">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: MIX_COLOURS[i % MIX_COLOURS.length] }} aria-hidden />
                      <span className="min-w-0 flex-1 text-ink">{tcl(c)}</span>
                      <span className="w-12 text-right tabular-nums text-ink">{mix[c]}</span>
                      <span className="w-12 text-right text-xs tabular-nums text-muted">{Math.round(((mix[c] ?? 0) / mixTotal) * 100)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Section>
          )}

          {summary.data && summary.data.topGaps.length > 0 && (
            <Section
              title={t("topGaps")}
              action={
                <Button size="sm" variant="secondary" icon={Copy} onClick={() => void navigator.clipboard.writeText(summary.data!.sharingText).then(() => setCopied(true))}>
                  {copied ? tApp("copied") : t("copySummary")}
                </Button>
              }
            >
              <ol className="flex flex-col divide-y divide-line">
                {summary.data.topGaps.map((g) => (
                  <li key={g.rank} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded bg-iqas-amber text-xs font-medium text-iqas-deep">{g.rank}</span>
                    <span className="text-sm leading-5 text-ink">{g.plainText}</span>
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </div>
      </div>

      {report.data && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title={t("priority")} description={t("priorityIntro")}>
            {report.data.priorityMap.length === 0 ? (
              <p className="text-sm text-muted">{t("noPriorities")}</p>
            ) : (
              <ol className="flex flex-col gap-2 text-sm">
                {report.data.priorityMap.slice(0, 10).map((p) => (
                  <li key={p.dimensionCode} className="flex items-baseline justify-between gap-3 rounded-lg border border-line px-3 py-2">
                    <span>
                      {p.rank}. <span className="font-medium">{p.dimensionCode}</span> {p.name}
                      {p.gateOrRedFlag && <Badge tone="danger" className="ml-2">{t("gate")}</Badge>}
                    </span>
                    <span className="shrink-0 text-xs text-muted">{t("impact", { impact: formatDecimal(p.impact, locale) })}</span>
                  </li>
                ))}
              </ol>
            )}
          </Section>
          <Section title={t("evidenceGaps")} description={t("evidenceGapsIntro")}>
            {report.data.evidenceGaps.length === 0 ? (
              <p className="text-sm text-muted">{t("noGaps")}</p>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {report.data.evidenceGaps.map((g) => <li key={g.dimensionCode}><span className="font-medium">{g.dimensionCode}</span> {g.name}</li>)}
              </ul>
            )}
          </Section>
        </div>
      )}

      {report.data && (
        <Section title={t("provenance")}>
          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[180px_1fr]">
            <dt className="text-muted">{t("prov.library")}</dt><dd>{report.data.provenance.libraryVersion} {report.data.provenance.libraryLabel && <Badge tone="amber">DEMO</Badge>}</dd>
            <dt className="text-muted">{t("prov.weights")}</dt><dd>{report.data.provenance.weightSet}</dd>
            <dt className="text-muted">{t("prov.scoring")}</dt><dd>{report.data.provenance.scoringConfig}</dd>
            <dt className="text-muted">{t("prov.engine")}</dt><dd>{report.data.provenance.engineVersion}</dd>
            <dt className="text-muted">{t("prov.hash")}</dt><dd className="break-all font-mono text-xs">{report.data.provenance.inputsHash}</dd>
            <dt className="text-muted">{t("prov.generated")}</dt><dd>{formatDate(report.data.provenance.generatedAt, locale)}</dd>
          </dl>
        </Section>
      )}

      {full && (
        <>
          <ManualGates />
          <Findings />
          <LiveTrace />
          <Snapshots />
          <Corrections />
        </>
      )}
    </div>
  );
}

/** Median (rounded up), floor, material segments, gates and red flags, as the engine applied them. */
function Rules({ rating }: { rating: RatingTrace | undefined }) {
  const t = useTranslations("results");
  if (!rating) return <span className="text-muted">—</span>;
  const tags: string[] = [];
  if (rating.median?.roundedUp) tags.push(t("roundedUp", { from: rating.median.value }));
  if (rating.floor?.applied) tags.push(t("floorApplied", { id: rating.floor.id }));
  if (rating.segmentHold?.applied) tags.push(t("segmentHeld"));
  for (const g of rating.gates) if (g.applied) tags.push(t("gateApplied", { id: g.id, cap: g.capLevel ?? "" }));
  for (const f of rating.redFlags) if (f.applied) tags.push(f.capLevel ? t("redFlagCapped", { id: f.id, cap: f.capLevel }) : t("redFlagLowered", { id: f.id }));
  if (!tags.length) return <span className="text-xs text-muted">{t("noRules")}</span>;
  return (
    <ul className="flex flex-col gap-1 text-xs">
      {tags.map((tag) => <li key={tag}>{tag}</li>)}
    </ul>
  );
}
