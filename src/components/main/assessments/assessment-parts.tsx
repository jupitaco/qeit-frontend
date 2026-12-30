"use client";
import { formatDateTime } from "@/lib/format";
import { AuditType } from "@/types/admin";
import { AssessmentDetailsType, FullAssessmentType } from "@/types/assessments";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { useActivityLabel } from "../../audit-table";
import { ProgressBar, Section, Stepper } from "../../ui/screens-uis";

/** Progress by domain: criteria answered, of those in each domain (an interim update counts only its focus). */
export function DomainProgress({
  full,
  title,
  intro,
}: {
  full: Pick<FullAssessmentType, "library" | "responses" | "assessment">;
  title: string;
  intro: string;
}) {
  const t = useTranslations("overview");
  const { library, responses, assessment } = full;
  const rows = useMemo(() => {
    const answered = new Set(responses.map((r) => r.criterionId));
    const focus = assessment.interimFocus
      ? new Set(assessment.interimFocus.criterionIds)
      : null;
    return [...library.domains]
      .sort((x, y) => x.order - y.order)
      .map((domain) => {
        const ids = library.dimensions
          .filter((d) => d.domain === domain.code)
          .flatMap((d) =>
            d.criteria
              .filter(
                (c) => c.status !== "retired" && (!focus || focus.has(c.id)),
              )
              .map((c) => c.id),
          );
        return {
          domain,
          total: ids.length,
          answered: ids.filter((id) => answered.has(id)).length,
        };
      })
      .filter((row) => row.total > 0);
  }, [responses, library, assessment.interimFocus]);
  return (
    <Section title={title} description={intro} bodyClassName="p-0">
      <ul>
        {rows.map(({ domain, total, answered }) => (
          <ProgressRow
            key={domain.code}
            code={domain.abbr || domain.code}
            name={domain.name}
            value={answered}
            total={total}
            label={t("ofTotal", { n: answered, total })}
          />
        ))}
      </ul>
    </Section>
  );
}

/** One row of a progress list: a mono code, the name, a 200px bar and "6 of 8". */
export function ProgressRow({
  code,
  name,
  value,
  total,
  label,
}: {
  code: string;
  name: string;
  value: number;
  total: number;
  label: string;
}) {
  return (
    <li className="flex items-center gap-4 border-b border-line px-4 py-2.5 last:border-0">
      <span className="w-12 shrink-0 font-mono text-xs text-muted">{code}</span>
      <span className="min-w-0 flex-1 text-sm leading-5 text-ink">{name}</span>
      <span className="hidden w-50 shrink-0 sm:block">
        <ProgressBar value={total ? (value / total) * 100 : 0} />
      </span>
      <span className="w-14 shrink-0 text-right text-xs text-muted">
        {label}
      </span>
    </li>
  );
}

/** Recent activity: what happened in 14px ink, then who and when in a muted 12px line, newest first. */
export function ActivityList({
  items,
  empty,
}: {
  items: AuditType[];
  empty: string;
}) {
  const locale = useLocale();
  const label = useActivityLabel();
  if (!items.length) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col gap-1">
      {items.map((entry) => (
        <li key={entry.id} className="flex flex-col">
          <span className="text-sm leading-5 text-ink">{label(entry)}</span>
          <span className="text-xs leading-4 text-muted">
            {entry.actor.name ?? "QEIT"} · {formatDateTime(entry.at, locale)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Review status: a segmented bar and one fact per state, for the lead's overview. */
export function ReviewStatus({
  counts,
  total,
}: {
  counts: {
    approved: number;
    submitted: number;
    rejected: number;
    draft: number;
  };
  total: number;
}) {
  const t = useTranslations("home");
  const notStarted = Math.max(
    0,
    total - counts.approved - counts.submitted - counts.rejected - counts.draft,
  );
  const parts: [string, number, string][] = [
    [t("review.approved"), counts.approved, "#8e9bc4"],
    [t("review.waiting"), counts.submitted, "#6876a8"],
    [t("review.returned"), counts.rejected, "#2f3f7a"],
    [t("review.draft"), counts.draft, "#172861"],
    [t("review.notStarted"), notStarted, "#dee0e5"],
  ];
  return (
    <Section
      title={t("review.title")}
      description={t("review.intro", { count: total })}
    >
      <div className="flex flex-col gap-3">
        <div className="flex h-1.5 gap-0.5 overflow-hidden" aria-hidden>
          {parts
            .filter(([, n]) => n > 0)
            .map(([name, n, colour]) => (
              <span
                key={name}
                className="h-full rounded-full"
                style={{ flexGrow: n, backgroundColor: colour }}
              />
            ))}
        </div>
        <dl className="flex flex-col gap-2">
          {parts.map(([name, n]) => (
            <div
              key={name}
              className="flex flex-col gap-1 rounded-[var(--radius-control)] border border-line bg-white p-3"
            >
              <dt className="text-xs leading-4 text-muted">{name}</dt>
              <dd className="text-sm font-medium leading-5 text-ink">{n}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

const STEPS = [
  "draft",
  "in_progress",
  "in_review",
  "validated",
  "signed",
  "closed",
] as const;

/** The cycle stepper in a white card; on phones "Step 2 of 6 · In progress" over a bar. */
export function CycleStepper({
  assessment: a,
}: {
  assessment: Pick<AssessmentDetailsType, "status" | "signoff">;
}) {
  const t = useTranslations("overview");
  const step =
    a.status === "draft"
      ? 0
      : a.status === "in_progress" || a.status === "suspended"
        ? 1
        : a.status === "in_review"
          ? 2
          : a.status === "validated"
            ? a.signoff
              ? 4
              : 3
            : 5;
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3">
      <div className="hidden sm:block">
        <Stepper
          steps={STEPS.map((s) => t(`steps.${s}`))}
          current={step}
          allDone={a.status === "closed"}
          label={t("stepsLabel")}
        />
      </div>
      <div className="flex flex-col gap-2 sm:hidden">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-medium text-ink">
            {t("stepOf", { n: step + 1, name: t(`steps.${STEPS[step]}`) })}
          </span>
          <span className="text-xs text-muted">{t("stepRange")}</span>
        </div>
        <ProgressBar
          value={
            ((step + (a.status === "closed" ? 1 : 0.5)) / STEPS.length) * 100
          }
          label={t("stepsLabel")}
        />
      </div>
    </div>
  );
}
