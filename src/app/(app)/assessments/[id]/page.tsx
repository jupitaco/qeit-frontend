"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight, Paperclip, Target } from "lucide-react";
import { Badge, SegmentedTabs } from "@/components/ui";
import { StatusBadge } from "@/components/common";
import { criterionName, useAssessment } from "@/lib/assessment-context";
import { formatDecimal } from "@/lib/format";
import { useSession } from "@/lib/session";

type Filter = "all" | "mine" | "todo" | "rejected" | "focus";

/** The criteria of the assessment, by domain and dimension, with each one's status and level. */
export default function CriteriaPage() {
  const t = useTranslations("assessment");
  const te = useTranslations("entry");
  const locale = useLocale();
  const { me } = useSession();
  const { assessment, library, responses, evidence, result: score } = useAssessment();
  const membership = me?.memberships.find((m) => m.assessmentId === assessment.id && m.dimensionCodes?.length);
  const mine = membership?.dimensionCodes ?? null;
  const focus = assessment.interimFocus;
  const [filter, setFilter] = useState<Filter>(focus ? "focus" : mine ? "mine" : "all");
  const byId = useMemo(() => new Map(responses.map((r) => [r.criterionId, r])), [responses]);
  const evidenceCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of evidence) if (e.status === "active") m.set(e.criterionId, (m.get(e.criterionId) ?? 0) + 1);
    return m;
  }, [evidence]);
  const options: Filter[] = [...(focus ? (["focus"] as const) : []), ...(mine ? (["mine"] as const) : []), "all", "todo", "rejected"];
  const labels: Record<Filter, string> = { all: t("filterAll"), mine: t("filterMine"), todo: t("filterTodo"), rejected: t("filterRejected"), focus: t("filterFocus") };
  const keep = (criterionId: string, dimensionCode: string) => {
    const status = byId.get(criterionId)?.status ?? "unanswered";
    if (filter === "mine") return Boolean(mine?.includes(dimensionCode));
    if (filter === "focus") return Boolean(focus?.criterionIds.includes(criterionId));
    if (filter === "todo") return ["unanswered", "draft", "rejected"].includes(status);
    if (filter === "rejected") return status === "rejected";
    return true;
  };
  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label={t("tabs.criteria")}>
        <SegmentedTabs options={options.map((o) => labels[o])} value={labels[filter]} onChange={(label) => setFilter(options.find((o) => labels[o] === label)!)} label={t("tabs.criteria")} />
      </div>
      {[...library.domains].sort((a, b) => a.order - b.order).map((domain) => {
        const dims = library.dimensions
          .filter((d) => d.domain === domain.code)
          .map((d) => ({ d, items: d.criteria.filter((c) => c.status !== "retired" && keep(c.id, d.code)) }))
          .filter((x) => x.items.length);
        if (!dims.length) return null;
        return (
          <section key={domain.code} className="rounded-[var(--radius-control)] border border-line bg-white">
            <h2 className="border-b border-line px-4 py-3 text-base font-medium">
              <span className="text-muted">{domain.abbr || domain.code}</span> · {domain.name}
              {score?.domains[domain.code]?.level && <span className="ml-2 text-sm font-normal text-muted">{te("levelShort", { level: formatDecimal(score.domains[domain.code]!.level, locale) })}</span>}
            </h2>
            <div className="divide-y divide-line/70">
              {dims.map(({ d, items }) => {
                const trace = score?.dimensions[d.code];
                return (
                  <div key={d.code} className="px-4 py-3">
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-medium">
                        {d.code} {d.name} {d.principleLabels.length > 0 && <span className="font-normal text-muted">· {d.principleLabels.join(", ")}</span>}
                      </h3>
                      <span className="text-xs text-muted">
                        {trace?.level ? te("levelShort", { level: formatDecimal(trace.level, locale) }) : te("notRated")}
                        {trace?.gates.some((g) => g.applied) && <Badge tone="danger" className="ml-2">{te("gateApplied")}</Badge>}
                        {trace?.redFlags.some((f) => f.applied) && <Badge tone="danger" className="ml-2">{te("redFlagApplied")}</Badge>}
                      </span>
                    </div>
                    <ul className="flex flex-col gap-1">
                      {items.map((c) => {
                        const r = byId.get(c.id);
                        const ct = score?.criteria[c.id];
                        const n = evidenceCount.get(c.id) ?? 0;
                        return (
                          <li key={c.id}>
                            <Link href={`/assessments/${assessment.id}/criteria/${c.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-subtle">
                              <span className="w-16 shrink-0 text-xs tabular-nums text-muted">{c.id}</span>
                              <span className="min-w-0 flex-1 text-sm">
                                {criterionName(c)}
                                {focus?.criterionIds.includes(c.id) && <Target size={12} className="ml-1 inline text-primary" aria-label={t("inFocus")} />}
                              </span>
                              {n > 0 && (
                                <span className="flex items-center gap-1 text-xs text-muted" title={te("evidenceCount", { count: n })}>
                                  <Paperclip size={12} aria-hidden /> {n}
                                </span>
                              )}
                              <span className="hidden w-32 text-right text-xs text-muted sm:block">{ct ? te(`trace.${ct.status}`, { level: formatDecimal(ct.finalLevel ?? null, locale) }) : ""}</span>
                              <StatusBadge status={r?.status ?? "unanswered"} />
                              <ChevronRight size={14} className="text-faint" aria-hidden />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
