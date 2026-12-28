"use client";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CirclePlay,
  ClipboardCheck,
  CopyPlus,
  FileText,
  FolderOpen,
  ListChecks,
  Lock,
  Paperclip,
  Play,
  Send,
  ShieldCheck,
  Stamp,
  Users,
} from "lucide-react";
import { Avatar, Button, ButtonLink, Fact, PageHeader, Section, StatTile } from "@/components/ui";
import { Notice } from "@/components/common";
import { Conclusions } from "@/components/conclusions";
import { EditSetup } from "@/components/edit-setup";
import { RoleBadge, initialsOf, tintFor } from "@/components/people";
import { ActivityList, CycleStepper, DomainProgress } from "@/components/assessment-parts";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate } from "@/lib/format";
import { useCall } from "@/lib/use-api";

/** Assessment overview (Figma "Assessment overview"): the cycle, what is answered, who is on it, and what is pinned. */
export default function AssessmentOverviewPage() {
  const t = useTranslations("overview");
  const tr = useTranslations("roles");
  const th = useTranslations("home");
  const locale = useLocale();
  const { assessment: a, library, responses, evidence, can, act, transition, busy, reload } = useAssessment();
  const members = useCall("listMembers", { params: { id: a.id } });
  const audit = useCall("listAudit", can("audit.read") ? { query: { assessmentId: a.id, limit: 3 } } : null);
  const base = `/assessments/${a.id}`;
  const configure = can("assessment.configure");
  const allowed = a.allowedTransitions;
  const p = a.progress;
  const total = a.interimFocus?.criterionIds.length ?? p.criteria;
  const permissionMissing = a.permissionRequired && !a.permission;
  const active = evidence.filter((e) => e.status === "active");
  const files = active.filter((e) => e.kind === "file").length;

  const statusLine =
    a.status === "validated" && a.validatedAt
      ? t("since.validated", { date: formatDate(a.validatedAt, locale) })
      : a.status === "closed" && a.closedAt
        ? t("since.closed", { date: formatDate(a.closedAt, locale) })
        : t(`since.${a.status}`);
  const description = [
    statusLine,
    a.kind === "interim" ? t("kind.interim") : t("kind.full"),
    a.mode === "self_assessment" ? t("selfAssessment") : null,
    a.scope === "participant" && a.participantInstitution ? a.participantInstitution.name : t("scope.ecosystem"),
    t(`reviewMode.${a.reviewMode}`),
  ]
    .filter(Boolean)
    .join(" · ");

  const actions = (
    <>
      {permissionMissing && can("permission.record") && a.status !== "closed" && (
        <Button variant="secondary" icon={FileText} onClick={() => act("permission")}>
          {t("recordPermission")}
        </Button>
      )}
      {configure && allowed.includes("start") && (
        <Button icon={Play} disabled={busy} onClick={() => void transition("start")}>
          {t("startAssessment")}
        </Button>
      )}
      {configure && allowed.includes("suspend") && (
        <Button variant="secondary" onClick={() => act("suspend")}>
          {t("suspend")}
        </Button>
      )}
      {configure && allowed.includes("resume") && (
        <Button icon={CirclePlay} disabled={busy} onClick={() => void transition("resume")}>
          {t("resume")}
        </Button>
      )}
      {configure && allowed.includes("submit-for-review") && (
        <Button icon={Send} onClick={() => act("submit")}>
          {t("submitForReview")}
        </Button>
      )}
      {a.status === "in_review" && can("review.decide") && (
        <ButtonLink href={`${base}/review`} icon={ListChecks}>
          {t("openReview")}
        </ButtonLink>
      )}
      {can("signoff.validate") && (a.status === "in_review" || (a.status === "validated" && !a.signoff)) && (
        <ButtonLink href={`${base}/validation`} variant={a.status === "in_review" ? "accent" : "primary"} icon={Stamp}>
          {t("openValidation")}
        </ButtonLink>
      )}
      {can("assessment.close") && allowed.includes("close") && (
        <ButtonLink href={`${base}/validation`} variant="secondary" icon={Lock}>
          {t("closeIt")}
        </ButtonLink>
      )}
      {configure && a.kind === "full" && a.status === "closed" && (
        <Button variant="secondary" icon={CopyPlus} onClick={() => act("interim")}>
          {t("newInterim")}
        </Button>
      )}
      {a.status === "closed" && (can("results.read_full") || can("results.read_summary")) && (
        <ButtonLink href={`${base}/results`} icon={FileText}>
          {t("openResults")}
        </ButtonLink>
      )}
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={a.title} description={description} actions={actions} />

      {(a.status === "draft" || a.status === "in_progress") && permissionMissing && (
        <Notice tone="warn" title={t("notOpenTitle")}>
          {t("notOpenBody")}
        </Notice>
      )}
      {a.status === "suspended" && (
        <Notice tone="warn" title={t("suspendedTitle")}>
          {t("suspendedBody")}
        </Notice>
      )}
      {a.status === "in_review" && p.rejected > 0 && (
        <Notice tone="warn" title={t("returnedTitle", { count: p.rejected })}>
          {t("returnedBody")}
        </Notice>
      )}
      {!a.comparable && <Notice tone="warn">{t("notComparable")}</Notice>}
      {a.interimFocus && <Notice>{t("focusNote", { count: a.interimFocus.criterionIds.length })}</Notice>}
      {a.parentAssessmentId && (
        <p className="-mt-2 text-sm text-muted">
          <Link href={`/assessments/${a.parentAssessmentId}`} className="text-primary hover:underline">
            {t("parent")}
          </Link>
        </p>
      )}

      <CycleStepper assessment={a} />

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <StatTile
          icon={ClipboardCheck}
          label={t("answered")}
          value={t("ofTotal", { n: p.answered, total })}
          hint={
            a.status === "draft" && permissionMissing
              ? t("opensWithPermission")
              : total - p.answered > 0
                ? t("stillOpen", { count: total - p.answered })
                : t("allAnswered")
          }
        />
        <StatTile icon={Send} label={t("submittedStat")} value={p.submitted} hint={p.rejected > 0 ? t("returnedHint", { count: p.rejected }) : "—"} />
        <StatTile
          icon={CheckCircle2}
          label={t("approvedStat")}
          value={p.approved}
          hint={a.status === "in_review" && p.submitted - p.approved > 0 ? t("waitingDecision", { count: p.submitted - p.approved }) : a.reviewMode === "maker_checker" ? t("bySecond") : "—"}
        />
        <StatTile icon={Paperclip} label={t("evidenceStat")} value={active.length} hint={active.length ? t("evidenceHint", { files, refs: active.length - files }) : "—"} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          {a.status === "draft" && configure && (
            <Section title={t("beforeTitle")} description={t("beforeIntro")} bodyClassName="p-0">
              <ul className="flex flex-col py-1.5">
                <ChecklistRow
                  icon={Users}
                  title={t("teamInvited")}
                  detail={members.data ? t("teamDetail", { count: members.data.items.length, pending: members.data.invitations.filter((i) => i.status === "pending").length }) : "…"}
                  done={Boolean(members.data && members.data.items.length > 1)}
                  href={can("members.manage") ? `${base}/team` : undefined}
                />
                <ChecklistRow
                  icon={ShieldCheck}
                  title={t("permissionItem")}
                  detail={!a.permissionRequired ? t("permissionNotNeeded") : a.permission ? t("permissionDone", { reference: a.permission.reference }) : t("permissionTodo")}
                  done={!permissionMissing}
                  onClick={permissionMissing && can("permission.record") ? () => act("permission") : undefined}
                />
                <ChecklistRow
                  icon={CalendarDays}
                  title={t("datesItem")}
                  detail={a.startDate && a.endDate ? t("datesValue", { start: formatDate(a.startDate, locale), end: formatDate(a.endDate, locale) }) : "—"}
                  done={Boolean(a.startDate && a.endDate)}
                />
                <ChecklistRow
                  icon={FolderOpen}
                  title={t("configItem")}
                  detail={`${a.libraryVersion.key} ${a.libraryVersion.version} · ${a.weightSet.key} ${a.weightSet.version} · ${a.scoringConfig.key} ${a.scoringConfig.version}`}
                  done
                />
              </ul>
            </Section>
          )}

          {a.status === "in_review" && (can("conclusions.write") || can("conclusions.approve")) && <Conclusions />}

          <DomainProgress full={{ library, responses, assessment: a }} title={t("progressTitle")} intro={t("progressIntro")} />

          {can("audit.read") && (
            <Section
              title={t("activityTitle")}
              action={
                <Link href={`${base}/activity`} className="text-sm text-primary hover:underline">
                  {t("seeAll")}
                </Link>
              }
            >
              {audit.data ? <ActivityList items={audit.data.items} empty={t("activityNone")} /> : <p className="text-sm text-muted">…</p>}
            </Section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Section
            title={t("teamTitle")}
            description={members.data ? t("people", { count: members.data.items.length }) : undefined}
            action={
              can("members.manage") ? (
                <ButtonLink href={`${base}/team`} size="sm" variant="secondary">
                  {t("invite")}
                </ButtonLink>
              ) : undefined
            }
            bodyClassName="p-0"
          >
            <ul className="py-1">
              {(members.data?.items ?? []).slice(0, 8).map((m) => (
                <li key={`${m.userId}-${m.role}`} className="flex items-center gap-3 px-4 py-2">
                  <Avatar initials={initialsOf(m.name)} color={tintFor(m.userId)} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{m.name}</span>
                  <RoleBadge member={m} label={m.role === "assessment_lead" ? th("short.lead") : m.role === "criterion_owner" ? th("short.owner") : tr(m.role)} />
                </li>
              ))}
              {members.data && members.data.items.length > 8 && (
                <li className="px-4 py-2 text-sm">
                  <Link href={`${base}/team`} className="text-primary hover:underline">
                    {t("teamMore", { count: members.data.items.length })}
                  </Link>
                </li>
              )}
            </ul>
          </Section>

          <Section title={t("pinnedTitle")}>
            <div className="flex flex-col gap-2">
              <Fact label={t("libraryFact")} value={`${a.libraryVersion.key} ${a.libraryVersion.version}${library.status === "demo" ? " (DEMO)" : ""}`} />
              <Fact label={t("weightsFact")} value={`${a.weightSet.key} ${a.weightSet.version} · ${a.scoringConfig.key} ${a.scoringConfig.version}`} />
              <Fact label={t("datesFact")} value={a.startDate && a.endDate ? t("datesValue", { start: formatDate(a.startDate, locale), end: formatDate(a.endDate, locale) }) : "—"} />
              {a.effort.targetHours && <Fact plain label={t("effortFact")} value={t("effortValue", { hours: a.effort.targetHours })} />}
              {a.effort.expectedHours && <Fact plain label={t("expectedFact")} value={t("expectedValue", { hours: a.effort.expectedHours, days: a.effort.elapsedDays ?? "—" })} />}
              {a.nextDue && <Fact plain label={t("nextFact")} value={t("nextValue", { date: formatDate(a.nextDue, locale) })} />}
              {configure && a.status === "draft" && <EditSetup assessmentId={a.id} onSaved={reload} trigger="link" />}
            </div>
          </Section>

          {a.permission && (
            <Notice tone="ok">{t("permissionOk", { date: formatDate(a.permission.recordedAt, locale), reference: a.permission.reference })}</Notice>
          )}
          {a.status === "validated" && <Notice tone="ok">{a.signoff ? t("signedNote", { name: a.signoff.signedBy.name }) : t("validatedNote")}</Notice>}
          {a.status === "closed" && (
            <Notice>
              {t("closedNote")}
              {a.nextDue && ` ${t("nextDueNote", { date: formatDate(a.nextDue, locale) })}`}
            </Notice>
          )}
        </div>
      </div>
    </div>
  );
}

function ChecklistRow({
  icon: Icon,
  title,
  detail,
  done,
  href,
  onClick,
}: {
  icon: typeof Users;
  title: string;
  detail: string;
  done: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const t = useTranslations("overview");
  const body = (
    <>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-subtle text-ink">
        <Icon size={16} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm leading-5 text-ink">{title}</span>
        <span className="truncate text-xs leading-4 text-muted">{detail}</span>
      </span>
      <span className="shrink-0 text-xs text-muted">{done ? t("done") : t("todo")}</span>
      {(href || onClick) && <ChevronRight size={16} className="shrink-0 text-ink" aria-hidden />}
    </>
  );
  const row = "flex w-full items-center gap-3 px-4 py-2 text-left";
  return (
    <li>
      {href ? (
        <Link href={href} className={`${row} hover:bg-subtle`}>
          {body}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={`${row} hover:bg-subtle`}>
          {body}
        </button>
      ) : (
        <div className={row}>{body}</div>
      )}
    </li>
  );
}
