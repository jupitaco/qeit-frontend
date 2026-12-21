"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, CircleAlert, Copy, PenLine, Stamp } from "lucide-react";
import { Badge, Button, Field, Section, Textarea } from "@/components/ui";
import { ErrorBox, LevelBar, Loading, Notice } from "@/components/common";
import { call } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate, formatDecimal, num } from "@/lib/format";
import { ratingSummary } from "@/lib/statement";
import { useCall } from "@/lib/use-api";
import { Corrections, Findings, LiveTrace, ManualGates, Snapshots } from "@/components/results-more";
import type { RatingTrace } from "@/lib/types";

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
  if (summary.loading && !summary.data) return <Loading />;
  const composite = report.data?.composite ?? summary.data?.composite ?? score?.composite ?? null;
  const dims = report.data?.ratingProfile ?? library.dimensions.map((d) => ({ dimensionCode: d.code, domainCode: d.domain, name: d.name, principles: d.principleLabels, rating: score?.dimensions[d.code], evidenceClassCounts: score?.dimensions[d.code]?.evidenceClassCounts ?? {} }));
  const domains = report.data?.domains ?? library.domains.map((d) => ({ code: d.code, name: d.name, rating: score?.domains[d.code] }));
  const self = assessment.mode === "self_assessment";
  const official = summary.data?.official ?? assessment.official;
  return (
    <div className="flex flex-col gap-6">
      {report.error && report.error.code !== "profile_and_composite_together" && <ErrorBox error={report.error} onRetry={report.reload} />}
      {report.error?.code === "profile_and_composite_together" && <Notice>{t("notYet")}</Notice>}
      {!assessment.comparable && <Notice tone="warn">{t("notComparable")}</Notice>}

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="flex flex-col justify-between rounded-[var(--radius-control)] bg-primary p-5 text-white">
          <div>
            <p className="text-sm text-white/75">{self ? t("selfProfile") : t("composite")}</p>
            <p className="mt-2 font-display text-6xl font-semibold tabular-nums">{self ? "—" : composite?.score ? formatDecimal(composite.score, locale, 1) : "—"}</p>
            {composite?.band && !self && <p className="mt-1 text-sm font-medium tracking-[0.12em] text-iqas-amber">{composite.band}</p>}
            {composite && <p className="mt-2 text-xs text-white/80">{t("coverage", { rated: composite.coverage.rated, total: composite.coverage.total })}</p>}
            {composite?.notRated === "zero" && <p className="mt-1 text-xs text-white/80">{t("notRatedZero")}</p>}
          </div>
          <p className="mt-4 text-sm leading-5 text-white/75">{summary.data?.questions.composite ?? t("compositeQuestion")}</p>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-white/85">
            {official ? <BadgeCheck size={14} aria-hidden /> : <CircleAlert size={14} aria-hidden />}
            {summary.data?.officialLabel ?? (official ? tApp("official") : tApp("unofficial"))}
          </p>
        </div>
        <div className="rounded-[var(--radius-control)] border border-line bg-white p-4">
          <h2 className="text-base font-medium">{t("domains")}</h2>
          <p className="text-sm text-muted">{summary.data?.questions.ratingProfile ?? t("profileQuestion")}</p>
          <table className="mt-3 w-full text-sm">
            <caption className="sr-only">{t("domains")}</caption>
            <tbody>
              {domains.map((d) => (
                <tr key={d.code} className="border-t border-line/70">
                  <th scope="row" className="py-2 pr-3 text-left font-normal">
                    <span className="font-medium">{d.code}</span> · {d.name}
                  </th>
                  <td className="w-56 py-2 pr-3">{d.rating?.level ? <LevelBar score={num(d.rating.level)} label={d.rating.label} /> : <span className="text-muted">{t("notRated")}</span>}</td>
                  <td className="w-16 py-2 text-right tabular-nums">{formatDecimal(d.rating?.score ?? null, locale, 1)}</td>
                  <td className="hidden w-12 py-2 pl-2 text-xs sm:table-cell">{d.rating?.gates.some((g) => g.applied) && <Badge tone="danger">{t("gate")}</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {summary.data && summary.data.topGaps.length > 0 && (
        <Section
          title={t("topGaps")}
          action={
            <Button
              size="sm"
              variant="secondary"
              icon={Copy}
              onClick={() => {
                void navigator.clipboard.writeText(summary.data!.sharingText).then(() => setCopied(true));
              }}
            >
              {copied ? tApp("copied") : t("copySummary")}
            </Button>
          }
        >
          <ol className="flex flex-col gap-2">
            {summary.data.topGaps.map((g) => (
              <li key={g.rank} className="rounded-lg border border-[#f0d9a8] bg-[#fff6e3] px-3 py-2 text-sm">
                {g.rank}. {g.plainText} <span className="text-xs text-muted">{g.principles.join(", ")}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {full && <Conclusions />}

      {full && (
        <Section title={t("dimensions")} description={t("dimensionsIntro")}>
          <div className="overflow-x-auto">
            <table className="stack-mobile w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-2 py-2 font-normal">{t("dimension")}</th>
                  <th className="px-2 py-2 font-normal">{t("level")}</th>
                  <th className="px-2 py-2 font-normal">{t("score")}</th>
                  <th className="px-2 py-2 font-normal">{t("confidence")}</th>
                  <th className="px-2 py-2 font-normal">{t("rules")}</th>
                </tr>
              </thead>
              <tbody>
                {dims.map((p) => (
                  <tr key={p.dimensionCode} className="border-b border-line/70 align-top last:border-0">
                    <td className="px-2 py-2" data-label={t("dimension")}>
                      <span className="font-medium">{p.dimensionCode}</span> {p.name}
                      {p.rating && <span className="block text-xs text-muted">{ratingSummary(ts, locale, p.rating, "dimension")}</span>}
                    </td>
                    <td className="px-2 py-2" data-label={t("level")}>{p.rating?.level ? <LevelBar score={num(p.rating.level)} label={p.rating.label} /> : <span className="text-muted">{t("notRated")}</span>}</td>
                    <td className="px-2 py-2 tabular-nums" data-label={t("score")}>{formatDecimal(p.rating?.score ?? null, locale, 1)} {p.rating?.band && <span className="text-xs text-muted">{p.rating.band}</span>}</td>
                    <td className="px-2 py-2" data-label={t("confidence")}>{p.rating?.confidence ?? "—"}</td>
                    <td className="px-2 py-2" data-label={t("rules")}><Rules rating={p.rating} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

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

/** Root-cause hypotheses per domain and the ecosystem conclusion: written by the lead, approved by the review authority. */
function Conclusions() {
  const t = useTranslations("conclusions");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { assessment, library, can, reload } = useAssessment();
  const c = assessment.conclusions;
  const [editing, setEditing] = useState(false);
  const [ecosystem, setEcosystem] = useState(c?.ecosystem ?? "");
  const [domains, setDomains] = useState<Record<string, string>>(c?.domains ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    if (!editing) {
      setEcosystem(c?.ecosystem ?? "");
      setDomains(c?.domains ?? {});
    }
  }, [c, editing]);
  const canWrite = can("conclusions.write") && assessment.status !== "closed" && assessment.status !== "draft";
  const canApprove = can("conclusions.approve") && ["in_review", "validated"].includes(assessment.status) && Boolean(c?.ecosystem) && !c?.approvedAt;
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setEditing(false);
      await reload();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const status = c?.approvedAt ? (
    <Badge tone="success" icon={BadgeCheck}>{t("approvedBy", { name: c.approvedBy?.name ?? "—", date: formatDate(c.approvedAt, locale) })}</Badge>
  ) : c ? (
    <Badge tone="amber">{t("awaiting")}</Badge>
  ) : null;
  return (
    <Section
      title={t("title")}
      description={t("intro")}
      action={
        <div className="flex flex-wrap items-center gap-2">
          {status}
          {canWrite && !editing && <Button size="sm" variant="secondary" icon={PenLine} onClick={() => setEditing(true)}>{c ? t("edit") : t("write")}</Button>}
          {canApprove && <Button size="sm" icon={Stamp} disabled={busy} onClick={() => void run(() => call("approveConclusions", { params: { id: assessment.id } }))}>{t("approve")}</Button>}
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBox error={error} />
        {editing ? (
          <>
            {c?.approvedAt && <Notice tone="warn">{t("clearsApproval")}</Notice>}
            <Field label={t("ecosystem")} htmlFor="ecosystem" hint={t("ecosystemHint")}>
              <Textarea id="ecosystem" rows={5} value={ecosystem} onChange={(e) => setEcosystem(e.target.value)} />
            </Field>
            {[...library.domains].sort((a, b) => a.order - b.order).map((d) => (
              <Field key={d.code} label={t("hypothesis", { domain: `${d.code} ${d.name}` })} htmlFor={`h-${d.code}`}>
                <Textarea id={`h-${d.code}`} rows={2} value={domains[d.code] ?? ""} onChange={(e) => setDomains((v) => ({ ...v, [d.code]: e.target.value }))} />
              </Field>
            ))}
            <div className="flex gap-2">
              <Button disabled={busy} onClick={() => void run(() => call("saveConclusions", { params: { id: assessment.id }, body: { ecosystem: ecosystem.trim() || null, domains } }))}>{tApp("save")}</Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>{tApp("cancel")}</Button>
            </div>
          </>
        ) : c ? (
          <>
            <div>
              <p className="text-sm font-medium">{t("ecosystem")}</p>
              <p className="whitespace-pre-line text-sm leading-6">{c.ecosystem ?? "—"}</p>
            </div>
            {Object.keys(c.domains).length > 0 && (
              <dl className="grid gap-2 text-sm sm:grid-cols-[220px_1fr]">
                {[...library.domains].sort((a, b) => a.order - b.order).filter((d) => c.domains[d.code]).map((d) => (
                  <div key={d.code} className="contents">
                    <dt className="text-muted">{d.code} {d.name}</dt>
                    <dd className="whitespace-pre-line">{c.domains[d.code]}</dd>
                  </div>
                ))}
              </dl>
            )}
            {c.updatedBy && <p className="text-xs text-muted">{t("writtenBy", { name: c.updatedBy.name, date: formatDate(c.updatedAt, locale) })}</p>}
          </>
        ) : (
          <p className="text-sm text-muted">{t("none")}</p>
        )}
      </div>
    </Section>
  );
}
