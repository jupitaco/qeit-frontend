"use client";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, Check, CheckCircle2, CircleDashed, FileText, Lock, Stamp } from "lucide-react";
import { Badge, Button, ButtonLink, Fact, PageHeader, Section } from "@/components/ui";
import { BandBadge, Notice } from "@/components/common";
import { CycleStepper } from "@/components/assessment-parts";
import { Conclusions } from "@/components/conclusions";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate, formatDecimal } from "@/lib/format";
import { useSession } from "@/lib/session";

/** Validation (Figma "Validate the assessment"): the checks, the conclusions, a results preview, then validate, sign off and close. */
export default function ValidationPage() {
  const t = useTranslations("validation");
  const ts = useTranslations("overview");
  const tr = useTranslations("roles");
  const locale = useLocale();
  const { me } = useSession();
  const { assessment: a, library, result: score, can, act } = useAssessment();
  const p = a.progress;
  const total = a.interimFocus?.criterionIds.length ?? p.criteria;
  const allApproved = p.approved >= total && total > 0;
  const myRole = a.myRoles[0] ? tr(a.myRoles[0]).toLowerCase() : null;
  const statusLine = a.status === "validated" && a.validatedAt ? ts("since.validated", { date: formatDate(a.validatedAt, locale) }) : a.status === "closed" && a.closedAt ? ts("since.closed", { date: formatDate(a.closedAt, locale) }) : ts(`since.${a.status}`);
  const canValidate = can("signoff.validate") && a.status === "in_review";
  const canSign = can("signoff.validate") && a.status === "validated" && !a.signoff;
  const canClose = can("assessment.close") && a.allowedTransitions.includes("close");
  const composite = score?.composite ?? null;
  const domains = Object.entries(score?.domains ?? {});
  const atThree = domains.filter(([, d]) => d.level !== null && Number(d.level) >= 3).length;
  const lowest = domains.filter(([, d]) => d.level !== null).sort((x, y) => Number(x[1].level) - Number(y[1].level))[0];
  const lowestName = lowest ? (library.domains.find((d) => d.code === lowest[0])?.abbr ?? lowest[0]) : null;
  const history = [
    a.closedAt && { what: t("history.closed"), at: a.closedAt },
    a.signoff && { what: t("history.signed", { name: a.signoff.signedBy.name }), at: a.signoff.at },
    a.validatedAt && { what: t("history.validated", { name: a.validatedBy?.name ?? "—" }), at: a.validatedAt },
    a.permission && { what: t("history.permission", { reference: a.permission.reference }), at: a.permission.recordedAt },
    { what: t("history.created"), at: a.createdAt },
  ].filter(Boolean) as { what: string; at: string }[];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={a.title}
        description={[statusLine, myRole ? t("youAre", { role: myRole }) : null].filter(Boolean).join(" · ")}
        actions={
          <>
            {(can("results.read_full") || can("results.read_summary")) && (
              <ButtonLink href={`/assessments/${a.id}/results`} variant="secondary" icon={FileText}>
                {t("openResults")}
              </ButtonLink>
            )}
            {canValidate && (
              <Button icon={CheckCircle2} onClick={() => act("validate")}>
                {t("validate")}
              </Button>
            )}
            {canSign && (
              <Button icon={BadgeCheck} onClick={() => act("signoff")}>
                {t("signoff")}
              </Button>
            )}
            {canClose && (
              <Button icon={Lock} onClick={() => act("close")}>
                {t("close")}
              </Button>
            )}
          </>
        }
      />
      <CycleStepper assessment={a} />
      {a.status === "in_review" && !allApproved && (
        <Notice tone="warn" title={t("notReadyTitle")}>
          {t("notReadyBody", { count: total - p.approved })}
        </Notice>
      )}
      {a.status === "validated" && <Notice tone="ok">{a.signoff ? ts("signedNote", { name: a.signoff.signedBy.name }) : ts("validatedNote")}</Notice>}
      {a.status === "closed" && <Notice tone="ok" title={t("closedTitle")}>{ts("closedNote")}</Notice>}
      {!can("signoff.validate") && a.status === "in_review" && <Notice>{t("authorityOnly")}</Notice>}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section title={t("checks")} description={t("checksIntro")} bodyClassName="p-0">
            <ul className="py-1.5">
              <Check2 done={allApproved} title={t("checkApproved")} detail={t("checkApprovedDetail", { approved: p.approved, total })} />
              <Check2 done={p.rejected === 0} title={t("checkReturned")} detail={p.rejected === 0 ? t("checkReturnedNone") : t("checkReturnedSome", { count: p.rejected })} />
              <Check2 done={Boolean(a.conclusions?.approvedAt)} title={t("checkConclusions")} detail={a.conclusions?.approvedAt ? t("checkConclusionsDone", { name: a.conclusions.approvedBy?.name ?? "—" }) : t("checkConclusionsTodo")} />
              <Check2 done={!a.permissionRequired || Boolean(a.permission)} title={t("checkPermission")} detail={a.permission ? a.permission.reference : a.permissionRequired ? t("checkPermissionTodo") : t("checkPermissionNotNeeded")} />
            </ul>
          </Section>
          <Conclusions />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Section title={t("preview")} description={a.official ? t("official") : t("unofficialUntil")} action={a.official ? <Badge tone="success">{t("officialShort")}</Badge> : <Badge tone="amber">{t("unofficialShort")}</Badge>}>
            {composite?.score ? (
              <div className="flex flex-col gap-2">
                <p className="flex items-center gap-3">
                  <span className="text-5xl font-semibold leading-none tracking-tight text-ink">{formatDecimal(composite.score, locale, 1)}</span>
                  <BandBadge band={composite.band} />
                </p>
                <Fact plain label={t("atThree")} value={t("ofTotal", { n: atThree, total: domains.length })} />
                {lowest && <Fact plain label={t("lowest")} value={`${lowestName} · ${formatDecimal(lowest[1].level, locale, 1)}`} />}
              </div>
            ) : (
              <p className="text-sm text-muted">{a.mode === "self_assessment" ? t("noCompositeSelf") : t("noComposite")}</p>
            )}
          </Section>
          <Section title={t("historyTitle")}>
            <ol className="flex flex-col gap-3 text-sm">
              {history.map((h, i) => (
                <li key={h.what} className="flex gap-3">
                  <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${i === 0 && a.status !== "closed" ? "bg-iqas-amber" : "bg-primary text-white"}`} aria-hidden>
                    {i === 0 && a.status !== "closed" ? <span className="h-1.5 w-1.5 rounded-full bg-iqas-deep" /> : <Check size={12} strokeWidth={3} />}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-ink">{h.what}</span>
                    <span className="text-xs text-muted">{formatDate(h.at, locale)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Section>
          {me && !can("signoff.validate") && (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Stamp size={14} aria-hidden /> {t("whoValidates")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Check2({ done, title, detail }: { done: boolean; title: string; detail: string }) {
  const t = useTranslations("overview");
  return (
    <li className="flex items-center gap-3 px-4 py-2">
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${done ? "bg-subtle text-primary" : "bg-[#fff6e3] text-[#8a5a0a]"}`}>
        {done ? <CheckCircle2 size={16} aria-hidden /> : <CircleDashed size={16} aria-hidden />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm leading-5 text-ink">{title}</span>
        <span className="truncate text-xs leading-4 text-muted">{detail}</span>
      </span>
      <span className="shrink-0 text-xs text-muted">{done ? t("done") : t("todo")}</span>
    </li>
  );
}
