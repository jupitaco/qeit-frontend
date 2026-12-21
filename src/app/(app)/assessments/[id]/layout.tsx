"use client";
import { use, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, CirclePause, CirclePlay, CopyPlus, Lock, Play, Send, Stamp } from "lucide-react";
import { Badge, Button, Field, Input, Modal, Textarea } from "@/components/ui";
import { ErrorBox, Loading, Notice, StatusBadge } from "@/components/common";
import { call, type RouteId } from "@/lib/api";
import { AssessmentContext, criteriaOf } from "@/lib/assessment-context";
import { formatDate, today } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import { EditSetup } from "@/components/edit-setup";

const TRANSITION_ROUTE: Record<string, RouteId> = {
  start: "startAssessment",
  suspend: "suspendAssessment",
  resume: "resumeAssessment",
  "submit-for-review": "submitAssessmentForReview",
  close: "closeAssessment",
};

export default function AssessmentLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations("assessment");
  const ta = useTranslations("assessments");
  const tApp = useTranslations("app");
  const locale = useLocale() as "en" | "fr" | "pt";
  const pathname = usePathname();
  const full = useCall("getAssessmentFull", { params: { id }, query: { lang: locale } });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<Error | null>(null);
  const [dialog, setDialog] = useState<null | "validate" | "signoff" | "close" | "interim" | "suspend">(null);
  const [statement, setStatement] = useState("");
  const [permission, setPermission] = useState({ reference: "", date: today() });
  const [interim, setInterim] = useState({ startDate: today(), endDate: "", changed: "" });
  if (full.loading && !full.data) return <Loading />;
  if (full.error) return <ErrorBox error={full.error} onRetry={full.reload} />;
  if (!full.data) return null;
  const { assessment, library } = full.data;
  const can = (p: string) => full.data!.permissions.includes(p);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      setDialog(null);
      setStatement("");
      await full.reload();
    } catch (e) {
      setActionError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const transition = (tr: string, reason?: string) => run(() => call(TRANSITION_ROUTE[tr]!, { params: { id }, body: reason ? { reason } : {} } as never));
  const base = `/assessments/${id}`;
  const tabs = [
    { href: base, label: t("tabs.criteria"), show: can("response.write") || can("results.read_full") },
    { href: `${base}/review`, label: t("tabs.review"), show: can("review.decide") },
    { href: `${base}/evidence`, label: t("tabs.evidence"), show: can("results.read_full") },
    { href: `${base}/results`, label: t("tabs.results"), show: can("results.read_full") || can("results.read_summary") },
    { href: `${base}/trends`, label: t("tabs.trends"), show: can("results.read_full") || can("results.read_summary") },
    { href: `${base}/actions`, label: t("tabs.actions"), show: can("actions.manage") || can("results.read_full") },
    { href: `${base}/files`, label: t("tabs.files"), show: can("workbook.generate") || can("import.run") || can("export.run") },
    { href: `${base}/team`, label: t("tabs.team"), show: can("members.manage") },
    { href: `${base}/activity`, label: t("tabs.activity"), show: can("audit.read") },
  ].filter((tab) => tab.show);
  const isActive = (href: string) => (href === base ? pathname === base || pathname.startsWith(`${base}/criteria`) : pathname.startsWith(href));
  const p = assessment.progress;
  const permissionMissing = assessment.permissionRequired && !assessment.permission;
  const allowed = assessment.allowedTransitions;
  const configure = can("assessment.configure");
  const focusCount = assessment.interimFocus?.criterionIds.length ?? null;
  return (
    <AssessmentContext.Provider value={{ ...full.data, result: full.data.score?.result ?? null, can, reload: full.reload, lang: locale }}>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">
            {assessment.kindLabel ?? ta("full")}
            {assessment.mode === "self_assessment" && ` · ${ta("selfAssessment")}`} · {assessment.libraryVersion.key}@{assessment.libraryVersion.version} · {formatDate(assessment.startDate, locale)} – {formatDate(assessment.endDate, locale)}
          </p>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl text-ink">
            {assessment.title} <StatusBadge status={assessment.status} />
            {assessment.official && <Badge tone="success" icon={BadgeCheck}>{tApp("official")}</Badge>}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {assessment.cycleLabel && <>{assessment.cycleLabel} · </>}
            {assessment.participantInstitution && <>{assessment.participantInstitution.name} · </>}
            {t("rules", { scoring: `${assessment.scoringConfig.key}@${assessment.scoringConfig.version}`, weights: `${assessment.weightSet.key}@${assessment.weightSet.version}` })}
            {assessment.parentAssessmentId && (
              <> · <Link href={`/assessments/${assessment.parentAssessmentId}`} className="hover:underline">{t("parent")}</Link></>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {configure && assessment.status === "draft" && <EditSetup assessmentId={id} onSaved={full.reload} />}
          {configure && allowed.includes("start") && <Button icon={Play} disabled={busy} onClick={() => void transition("start")}>{t("start")}</Button>}
          {configure && allowed.includes("suspend") && <Button variant="secondary" icon={CirclePause} disabled={busy} onClick={() => setDialog("suspend")}>{t("suspend")}</Button>}
          {configure && allowed.includes("resume") && <Button icon={CirclePlay} disabled={busy} onClick={() => void transition("resume")}>{t("resume")}</Button>}
          {configure && allowed.includes("submit-for-review") && <Button icon={Send} disabled={busy} onClick={() => void transition("submit-for-review")}>{t("submitForReview")}</Button>}
          {can("signoff.validate") && assessment.status === "in_review" && <Button icon={Stamp} onClick={() => setDialog("validate")}>{t("validate")}</Button>}
          {can("signoff.validate") && assessment.status === "validated" && !assessment.signoff && <Button icon={BadgeCheck} onClick={() => setDialog("signoff")}>{t("signoff")}</Button>}
          {can("assessment.close") && allowed.includes("close") && <Button variant="secondary" icon={Lock} onClick={() => setDialog("close")}>{t("closeIt")}</Button>}
          {configure && assessment.kind === "full" && assessment.status !== "draft" && <Button variant="secondary" icon={CopyPlus} onClick={() => setDialog("interim")}>{t("newInterim")}</Button>}
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3">
        <ErrorBox error={actionError} />
        {library.status === "demo" && <Notice tone="warn">{assessment.libraryVersion.label}</Notice>}
        {!assessment.comparable && <Notice tone="warn">{t("notComparable")}</Notice>}
        {assessment.status === "suspended" && <Notice tone="warn">{t("suspendedNote")}</Notice>}
        {assessment.status === "in_review" && <Notice>{t("inReviewNote")}</Notice>}
        {assessment.status === "validated" && <Notice tone="ok">{assessment.signoff ? t("signedNote", { name: assessment.signoff.signedBy.name }) : t("validatedNote")}</Notice>}
        {assessment.status === "closed" && <Notice>{t("closedNote")}{assessment.nextDue && ` ${t("nextDue", { date: formatDate(assessment.nextDue, locale) })}`}</Notice>}
        {focusCount !== null && <Notice>{t("focusNote", { count: focusCount })}</Notice>}
        {assessment.permission && <p className="text-xs text-muted">{t("permissionRecorded", { reference: assessment.permission.reference })}</p>}
        {permissionMissing && assessment.status !== "closed" && (
          <Notice tone="warn">
            <p>{t("permissionNeeded")}</p>
            {can("permission.record") && (
              <form
                className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(() => call("recordPermission", { params: { id }, body: permission }));
                }}
              >
                <Field label={t("permissionRef")} htmlFor="permissionRef" className="flex-1">
                  <Input id="permissionRef" compact value={permission.reference} onChange={(e) => setPermission((v) => ({ ...v, reference: e.target.value }))} />
                </Field>
                <Field label={t("permissionDate")} htmlFor="permissionDate">
                  <Input id="permissionDate" compact type="date" value={permission.date} onChange={(e) => setPermission((v) => ({ ...v, date: e.target.value }))} />
                </Field>
                <Button type="submit" disabled={busy || permission.reference.trim().length < 2}>{t("recordPermission")}</Button>
              </form>
            )}
          </Notice>
        )}
      </div>

      <dl className="mb-5 grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
        {[
          [t("criteria"), focusCount ?? p.criteria],
          [t("answered"), p.answered],
          [t("submitted"), p.submitted],
          [t("rejected"), p.rejected],
          [t("approved"), p.approved],
          [t("effort"), assessment.effort.expectedHours ? t("hours", { hours: assessment.effort.expectedHours }) : "—"],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-[var(--radius-control)] border border-line bg-white px-3 py-2">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {assessment.effort.targetHours && <p className="-mt-3 mb-5 text-xs text-muted">{t("effortTarget", { hours: assessment.effort.targetHours, days: assessment.effort.elapsedDays ?? "—" })}</p>}

      <nav aria-label={assessment.title} className="mb-5 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive(tab.href) ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm ${isActive(tab.href) ? "border-primary font-medium text-primary" : "border-transparent text-muted hover:text-ink"}`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {children}

      <Modal
        open={dialog === "validate" || dialog === "signoff"}
        onClose={() => setDialog(null)}
        title={dialog === "validate" ? t("validate") : t("signoff")}
        description={dialog === "validate" ? t("validateIntro") : t("signoffIntro")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>{tApp("cancel")}</Button>
            <Button icon={BadgeCheck} disabled={busy || statement.trim().length < 3} onClick={() => void run(() => call(dialog === "validate" ? "validateAssessment" : "signoffAssessment", { params: { id }, body: { statement } }))}>
              {dialog === "validate" ? t("validate") : t("signoff")}
            </Button>
          </>
        }
      >
        <Field label={t("statement")} htmlFor="statement" hint={t("statementHint")}>
          <Textarea id="statement" value={statement} onChange={(e) => setStatement(e.target.value)} />
        </Field>
      </Modal>
      <Modal
        open={dialog === "suspend"}
        onClose={() => setDialog(null)}
        title={t("suspend")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>{tApp("cancel")}</Button>
            <Button icon={CirclePause} disabled={busy} onClick={() => void transition("suspend", statement.trim() || undefined)}>{t("suspend")}</Button>
          </>
        }
      >
        <Field label={t("reason")} htmlFor="reason" hint={tApp("optional")}>
          <Textarea id="reason" value={statement} onChange={(e) => setStatement(e.target.value)} />
        </Field>
      </Modal>
      <Modal
        open={dialog === "close"}
        onClose={() => setDialog(null)}
        title={t("closeIt")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>{tApp("cancel")}</Button>
            <Button icon={Lock} disabled={busy} onClick={() => void transition("close")}>{t("closeIt")}</Button>
          </>
        }
      >
        <p className="text-sm leading-6">{t("closeConfirm")}</p>
      </Modal>
      <Modal
        open={dialog === "interim"}
        onClose={() => setDialog(null)}
        title={t("newInterim")}
        description={t("interimIntro")}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>{tApp("cancel")}</Button>
            <Button
              icon={CopyPlus}
              disabled={busy || !interim.startDate || !interim.endDate}
              onClick={() =>
                void run(async () => {
                  const changed = interim.changed.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
                  const created = await call("createInterim", { params: { id }, body: { startDate: interim.startDate, endDate: interim.endDate, changedCriterionIds: changed } });
                  window.location.assign(`/assessments/${created.id}`);
                })
              }
            >
              {t("createInterim")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={ta("start")} htmlFor="istart">
              <Input id="istart" type="date" value={interim.startDate} onChange={(e) => setInterim((v) => ({ ...v, startDate: e.target.value }))} />
            </Field>
            <Field label={ta("end")} htmlFor="iend">
              <Input id="iend" type="date" min={interim.startDate} value={interim.endDate} onChange={(e) => setInterim((v) => ({ ...v, endDate: e.target.value }))} />
            </Field>
          </div>
          <Field label={t("changedCriteria")} htmlFor="changed" hint={t("changedHint", { example: criteriaOf(library).slice(0, 2).map((c) => c.criterion.id).join(", ") })}>
            <Textarea id="changed" value={interim.changed} onChange={(e) => setInterim((v) => ({ ...v, changed: e.target.value }))} />
          </Field>
        </div>
      </Modal>
    </AssessmentContext.Provider>
  );
}
