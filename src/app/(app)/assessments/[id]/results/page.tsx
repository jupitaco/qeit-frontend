"use client";
import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Download, TriangleAlert } from "lucide-react";
import { Badge, Button, Input, Section, Select } from "@/components/ui";
import { ErrorBox, LevelBar, Loading } from "@/components/common";
import { CompositeAndProfile } from "@/components/results-parts";
import { api } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate, formatDateTime, formatScore } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";
import type { PlanItem, Results } from "@/lib/types";

const EFFORTS = ["low", "medium", "high"] as const;
const PRIORITIES = ["high", "medium", "low"] as const;

/** The rating profile and composite together, the gaps, priority map, plan and provenance (FR-QEIT-23, 25, 50). */
export default function ResultsPage() {
  const t = useTranslations("results");
  const te = useTranslations("entry");
  const tc = useTranslations("classes");
  const locale = useLocale();
  const { can } = useSession();
  const { assessment } = useAssessment();
  const { data, error, loading, reload } = useApi<{ results: Results }>(`/assessments/${assessment.id}/results`);
  const [planError, setPlanError] = useState<string | null>(null);
  const [showCriteria, setShowCriteria] = useState(false);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const r = data?.results;
  if (!r) return null;
  const dim = (code: string) => r.dimensions.find((d) => d.code === code);
  const categories = (r.provenance.settings.categories as { key: string; name: string }[] | undefined) ?? [];
  const categoryName = (key: string) => categories.find((c) => c.key === key)?.name ?? key;
  const editablePlan = can("plan.write") && assessment.status !== "closed";
  const savePlan = async (item: PlanItem, patch: Partial<PlanItem>) => {
    setPlanError(null);
    try {
      await api(`/assessments/${assessment.id}/plan/${item.id}`, { method: "PUT", body: patch });
      await reload();
    } catch (e) {
      setPlanError((e as Error).message);
    }
  };
  const domains = r.domains.length ? r.domains : [{ index: 0, name: "", short: "", question: "", level: null, score: null, rated: 0, dimensions: 0 }];
  const ruleText = r.provenance.rule.composite === "domains" ? t("ruleDomains") : t("ruleMedian");
  return (
    <div className="flex flex-col gap-6">
      <CompositeAndProfile composite={r.composite} band={r.band} domains={r.domains} official={r.official} />
      {r.counts.rated === 0 && <p className="text-sm text-muted">{t("noResults")}</p>}
      {r.counts.notAssessable > 0 && <p className="text-sm text-muted">{t("notAssessable", { count: r.counts.notAssessable })}</p>}
      {can("exports.create") && (
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/assessments/${assessment.id}/files`}>
            <Button variant="secondary" icon={Download}>{t("exports")}</Button>
          </Link>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t("topThree")}>
          <ol className="flex flex-col gap-2">
            {r.topThree.map((code) => {
              const d = dim(code);
              if (!d) return null;
              return (
                <li key={code} className="flex items-center justify-between gap-2 rounded-lg border border-[#f0d9a8] bg-[#fff6e3] px-3 py-2">
                  <span className="text-sm">
                    <span className="font-medium">{d.code}</span> {d.name}
                    <span className="block text-xs text-muted">{t("principle", { n: d.principle })}</span>
                  </span>
                  <LevelBar score={d.score} />
                </li>
              );
            })}
          </ol>
        </Section>
        <Section title={t("priorityMap")} description={t("priorityMapIntro")}>
          <table className="w-full table-fixed text-sm">
            <caption className="sr-only">{t("priorityMap")}</caption>
            <thead>
              <tr className="text-xs text-muted">
                <th scope="col" className="w-24 pb-2 text-left font-normal">
                  {t("priority")} / {t("effort")}
                </th>
                {EFFORTS.map((e) => (
                  <th key={e} scope="col" className="pb-2 text-left font-normal">
                    {t(`efforts.${e}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PRIORITIES.map((p) => (
                <tr key={p} className="border-t border-line/70 align-top">
                  <th scope="row" className="py-2 text-left text-xs font-normal text-muted">
                    {t(`priorities.${p}`)}
                  </th>
                  {EFFORTS.map((e) => (
                    <td key={e} className="py-2 pr-1">
                      <div className="flex flex-wrap gap-1">
                        {r.priorityMap
                          .filter((item) => item.priority === p && item.effort === e)
                          .map((item) => (
                            <Badge key={item.code} tone={p === "high" ? "danger" : p === "medium" ? "amber" : "neutral"}>
                              {item.code}
                            </Badge>
                          ))}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>

      <Section title={t("plan")} description={r.projectedComposite !== null ? t("projected", { value: r.projectedComposite }) : undefined}>
        <ErrorBox error={planError} />
        <div className="overflow-x-auto">
          <table className="stack-mobile w-full min-w-[980px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="py-2 pr-2 font-normal">{t("action")}</th>
                <th className="py-2 pr-2 font-normal">{t("dimensions")}</th>
                <th className="py-2 pr-2 font-normal">{t("priority")}</th>
                <th className="py-2 pr-2 font-normal">{t("target")}</th>
                <th className="py-2 pr-2 font-normal">{t("owner")}</th>
                <th className="py-2 pr-2 font-normal">{t("raci")}</th>
                <th className="py-2 pr-2 font-normal">{t("due")}</th>
                <th className="py-2 font-normal">{t("status")}</th>
              </tr>
            </thead>
            <tbody>
              {r.plan.map((item) => {
                const d = dim(item.dimensionCode);
                return (
                  <tr key={item.id} className="border-b border-line/70 align-top last:border-0">
                    <td className="py-2 pr-2" data-label={t("action")}>
                      <p className="font-medium">{item.id}</p>
                      <p className="text-xs text-muted">
                        {t(`gapKinds.${item.kind}` as never)} · {t(`intervention.${item.intervention}` as never)} · {t("months", { months: item.months })}
                      </p>
                    </td>
                    <td className="py-2 pr-2" data-label={t("dimensions")}>
                      {item.dimensionCode} {d?.name}
                      {d && <span className="text-xs text-muted"> · {t("principle", { n: d.principle })}</span>}
                      <p className="text-xs text-muted">
                        {formatScore(item.score, locale)} → {item.target}
                      </p>
                    </td>
                    <td className="py-2 pr-2" data-label={t("priority")}>
                      <Badge tone={item.priority === "high" ? "danger" : item.priority === "medium" ? "amber" : "neutral"}>{t(`priorities.${item.priority}`)}</Badge>
                    </td>
                    <td className="py-2 pr-2 tabular-nums" data-label={t("target")}>
                      {item.target}
                    </td>
                    <td className="py-2 pr-2" data-label={t("owner")}>
                      {editablePlan ? (
                        <Input
                          compact
                          aria-label={`${t("owner")} ${item.id}`}
                          defaultValue={item.ownerName ?? ""}
                          onBlur={(e) => e.target.value !== (item.ownerName ?? "") && void savePlan(item, { ownerName: e.target.value || null })}
                        />
                      ) : (
                        item.ownerName ?? "—"
                      )}
                    </td>
                    <td className="w-24 py-2 pr-2" data-label={t("raci")}>
                      {editablePlan ? (
                        <Select compact aria-label={`${t("raci")} ${item.id}`} value={item.raciRole ?? ""} onChange={(e) => void savePlan(item, { raciRole: e.target.value || null })}>
                          <option value="">—</option>
                          {["R", "A", "C", "I"].map((x) => (
                            <option key={x} value={x}>{x}</option>
                          ))}
                        </Select>
                      ) : (
                        item.raciRole ?? "—"
                      )}
                    </td>
                    <td className="w-40 py-2 pr-2" data-label={t("due")}>
                      {editablePlan ? (
                        <Input compact type="date" aria-label={`${t("due")} ${item.id}`} defaultValue={item.targetDate ?? ""} onBlur={(e) => e.target.value !== (item.targetDate ?? "") && void savePlan(item, { targetDate: e.target.value || null })} />
                      ) : (
                        formatDate(item.targetDate, locale)
                      )}
                    </td>
                    <td className="w-40 py-2" data-label={t("status")}>
                      {editablePlan ? (
                        <Select compact aria-label={`${t("status")} ${item.id}`} value={item.status} onChange={(e) => void savePlan(item, { status: e.target.value })}>
                          {["not-started", "in-progress", "done"].map((x) => (
                            <option key={x} value={x}>{t(`planStatus.${x}` as never)}</option>
                          ))}
                        </Select>
                      ) : (
                        t(`planStatus.${item.status}` as never)
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={t("dimensions")}>
        <div className="flex flex-col gap-4">
          {domains.map((domain) => {
            const rows = r.dimensions.filter((d) => (r.domains.length ? d.domain === domain.index : true));
            return (
              <div key={domain.index}>
                {domain.name && (
                  <h3 className="mb-1 text-sm font-medium">
                    {domain.short} · {domain.name}
                  </h3>
                )}
                <table className="stack-mobile w-full table-fixed text-sm">
                  <tbody>
                    {rows.map((d) => (
                      <tr key={d.code} className="border-t border-line/70">
                        <th scope="row" className="py-2 pr-3 text-left font-normal" data-label="">
                          <span className="tabular-nums text-muted">{d.code}</span> {d.name}
                          <span className="block text-xs text-muted">{t("principle", { n: d.principle })}</span>
                        </th>
                        <td className="w-64 py-2 pr-3" data-label="">
                          {d.score === null ? <span className="text-muted">{t("notRated")}</span> : <LevelBar score={d.score} />}
                        </td>
                        <td className="w-56 py-2 text-xs text-muted" data-label="">
                          {d.score !== null && `${t(`rules.${d.rule === "mean" ? "mean" : "median"}`)} · `}
                          {d.floor && `${t("floor")} ${d.floor.criterionId}`}
                          {d.heldBy && (
                            <span className="ml-2 inline-flex items-center gap-1 text-[#7a4f08]">
                              <TriangleAlert size={12} aria-hidden /> {t("heldBy", { name: d.heldBy.segment })}
                            </span>
                          )}
                        </td>
                        <td className="w-16 py-2 text-right text-xs text-muted" data-label="">
                          {d.rated}/{d.asked}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </Section>

      <Section
        title={t("criteria")}
        action={
          <Button size="sm" variant="secondary" onClick={() => setShowCriteria((v) => !v)} aria-expanded={showCriteria}>
            {showCriteria ? t("hide") : t("show")}
          </Button>
        }
      >
        {showCriteria && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="py-2 pr-2 font-normal">#</th>
                  <th className="py-2 pr-2 font-normal">{te("fromAnswer")}</th>
                  <th className="py-2 pr-2 font-normal">{te("fromMetric")}</th>
                  <th className="py-2 pr-2 font-normal">{te("combined")}</th>
                  <th className="py-2 pr-2 font-normal">{te("cap")}</th>
                  <th className="py-2 pr-2 font-normal">{te("finalScore")}</th>
                  <th className="py-2 pr-2 font-normal">{te("evidenceClass")}</th>
                </tr>
              </thead>
              <tbody>
                {r.criteria.map((c) => (
                  <tr key={c.id} className="border-b border-line/70">
                    <td className="py-1.5 pr-2">
                      <span className="tabular-nums text-muted">{c.id}</span> {c.title}
                      {c.segments.length > 0 && (
                        <span className="block text-xs text-muted">
                          {c.segments.map((sg) => `${sg.name}: ${sg.level ?? (sg.missingReason ? `— (${sg.missingReason})` : "—")}${sg.material ? " *" : ""}`).join(" · ")}
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 pr-2 tabular-nums">
                      {c.notAssessable ? te("notAssessable") : formatScore(c.level, locale)}
                      {c.category && <span className="block text-xs text-muted">{categoryName(c.category)}</span>}
                    </td>
                    <td className="py-1.5 pr-2 tabular-nums">{c.metric ? formatScore(c.metricLevel, locale) : ""}</td>
                    <td className="py-1.5 pr-2 tabular-nums">{formatScore(c.combined, locale)}</td>
                    <td className="py-1.5 pr-2 tabular-nums">{c.ceiling ?? "—"}</td>
                    <td className="py-1.5 pr-2 tabular-nums font-medium">
                      {formatScore(c.score, locale)} {c.confidence && <span className="text-xs text-muted">({c.confidence})</span>}
                    </td>
                    <td className="py-1.5 pr-2 text-xs">
                      {c.evidenceClass ? tc(c.evidenceClass) : "—"}
                      {c.fromOperationalData && c.score !== null && <span className="block text-muted">{t("operational")}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title={t("provenance")}>
        <ul className="flex flex-col gap-1 text-sm leading-6">
          <li>{t("library", { version: r.provenance.libraryVersion, date: formatDate(r.provenance.libraryPublishedOn, locale) })}</li>
          <li>{r.provenance.weights ? r.provenance.weights.join(" · ") : t("equalWeights")}</li>
          <li>
            {t("rule")}: {ruleText}
          </li>
          {r.provenance.signedOffAt && <li>{t("signedOffBy", { name: r.provenance.signedOffBy ?? "—", date: formatDate(r.provenance.signedOffAt, locale) })}</li>}
          {r.provenance.closedAt && <li>{t("closedOn", { date: formatDate(r.provenance.closedAt, locale) })}</li>}
          <li className="text-muted">{t("computed", { when: formatDateTime(r.computedAt, locale) })}</li>
        </ul>
      </Section>
    </div>
  );
}
