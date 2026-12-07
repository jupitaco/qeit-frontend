"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChevronRight, Paperclip } from "lucide-react";
import { SegmentedTabs } from "@/components/ui";
import { ErrorBox, Loading, StatusBadge } from "@/components/common";
import type { Entry } from "@/lib/api";
import { askedCriteria, useAssessment } from "@/lib/assessment-context";
import { formatScore } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

type Filter = "all" | "mine" | "todo" | "returned";

export default function CriteriaPage() {
  const t = useTranslations("assessment");
  const tr = useTranslations("results");
  const locale = useLocale();
  const router = useRouter();
  const { user, can } = useSession();
  const { assessment, library, assignments, myDimensions } = useAssessment();
  const entries = useApi<{ entries: Entry[] }>(can("entries.read") ? `/assessments/${assessment.id}/entries` : null);
  const [filter, setFilter] = useState<Filter>(user?.role === "owner" ? "mine" : "all");
  useEffect(() => {
    if (!can("entries.read")) router.replace(`/assessments/${assessment.id}/results`);
  }, [can, router, assessment.id]);
  const byId = useMemo(() => Object.fromEntries((entries.data?.entries ?? []).map((e) => [e.criterionId, e])), [entries.data]);
  if (!library || (entries.loading && !entries.data)) return <Loading />;
  if (entries.error) return <ErrorBox error={entries.error} onRetry={entries.reload} />;
  const asked = askedCriteria(library, assessment.cycleType);
  const keep = (criterionId: string, dimensionCode: string) => {
    const status = byId[criterionId]?.status ?? "unanswered";
    if (filter === "mine") return (myDimensions ?? assignments.filter((a) => a.userId === user?.id).map((a) => a.dimensionCode)).includes(dimensionCode);
    if (filter === "todo") return ["unanswered", "draft", "returned"].includes(status);
    if (filter === "returned") return status === "returned";
    return true;
  };
  const labels: Record<Filter, string> = { all: t("filterAll"), mine: t("filterMine"), todo: t("filterTodo"), returned: t("filterReturned") };
  const options: Filter[] = user?.role === "owner" || assignments.some((a) => a.userId === user?.id) ? ["mine", "all", "todo", "returned"] : ["all", "todo", "returned"];
  const domains = library.domains ?? [{ name: "", short: "", question: "" }];
  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label={t("tabs.criteria")}>
        <SegmentedTabs options={options.map((o) => labels[o])} value={labels[filter]} onChange={(label) => setFilter(options.find((o) => labels[o] === label)!)} label={t("tabs.criteria")} />
      </div>
      {domains.map((domain, domainIndex) => {
        const dimensions = library.dimensions.filter((d) => (library.domains ? d.domain === domainIndex : true));
        const shown = dimensions.map((d) => ({ d, items: asked.filter((c) => c.dimension.code === d.code && keep(c.id, d.code)) })).filter((x) => x.items.length);
        if (!shown.length) return null;
        return (
          <section key={domainIndex} className="rounded-[var(--radius-control)] border border-line bg-white">
            {domain.name && (
              <h2 className="border-b border-line px-4 py-3 text-base font-medium">
                <span className="text-muted">{domain.short}</span> · {domain.name}
              </h2>
            )}
            <div className="divide-y divide-line/70">
              {shown.map(({ d, items }) => {
                const owners = assignments.filter((a) => a.dimensionCode === d.code).map((a) => a.name);
                return (
                  <div key={d.code} className="px-4 py-3">
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-medium">
                        {d.code} {d.name} <span className="font-normal text-muted">· {tr("principle", { n: d.principle })}</span>
                      </h3>
                      <span className="text-xs text-muted">{owners.length ? owners.join(", ") : t("notAssigned")}</span>
                    </div>
                    <ul className="flex flex-col gap-1">
                      {items.map((c) => {
                        const e = byId[c.id];
                        return (
                          <li key={c.id}>
                            <Link href={`/assessments/${assessment.id}/criteria/${c.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-subtle">
                              <span className="w-12 shrink-0 text-xs tabular-nums text-muted">{c.id}</span>
                              <span className="min-w-0 flex-1 text-sm">{c.title}</span>
                              {e?.evidenceCount ? (
                                <span className="flex items-center gap-1 text-xs text-muted" title={String(e.evidenceCount)}>
                                  <Paperclip size={12} aria-hidden /> {e.evidenceCount}
                                </span>
                              ) : null}
                              <span className="hidden w-24 text-right text-xs text-muted sm:block">
                                {e?.notAssessable ? t("notAssessable") : e?.scored ? t("score", { score: formatScore(e.scored.score, locale) }) : ""}
                              </span>
                              <StatusBadge status={e?.status ?? "unanswered"} />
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
