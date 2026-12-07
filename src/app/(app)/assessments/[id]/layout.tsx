"use client";
import { use, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, CirclePause, CirclePlay, Lock, Send, Undo2 } from "lucide-react";
import { Button, Field, Input, Modal, Textarea } from "@/components/ui";
import { ErrorBox, Loading, Notice, StatusBadge } from "@/components/common";
import { api, type Library } from "@/lib/api";
import { AssessmentContext, type AssessmentData } from "@/lib/assessment-context";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

export default function AssessmentLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations("assessment");
  const ta = useTranslations("assessments");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const pathname = usePathname();
  const { user, can } = useSession();
  const data = useApi<AssessmentData>(`/assessments/${id}`);
  const version = data.data?.assessment.libraryVersion;
  const library = useApi<{ library: Library }>(version ? `/library/${version}?lang=${locale}` : null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "signoff" | "close">(null);
  const [note, setNote] = useState("");
  const [permissionRef, setPermissionRef] = useState("");
  if (data.loading && !data.data) return <Loading />;
  if (data.error) return <ErrorBox error={data.error} onRetry={data.reload} />;
  if (!data.data || !user) return null;
  const { assessment, parent, institution } = data.data;
  const act = async (path: string, body?: unknown) => {
    setBusy(true);
    setActionError(null);
    try {
      await api(`/assessments/${id}/${path}`, { method: "POST", body: body ?? {} });
      setDialog(null);
      setNote("");
      await data.reload();
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const base = `/assessments/${id}`;
  const tabs = [
    { href: base, label: t("tabs.criteria"), show: can("entries.read") },
    { href: `${base}/team`, label: t("tabs.team"), show: can("assessments.manage") },
    { href: `${base}/review`, label: t("tabs.review"), show: can("review.decide") },
    { href: `${base}/results`, label: t("tabs.results"), show: can("results.read") },
    { href: `${base}/files`, label: t("tabs.files"), show: can("workbook.use") || can("exports.create") },
    { href: `${base}/activity`, label: t("tabs.activity"), show: ["lead", "reviewer", "authority"].includes(user.role) },
  ].filter((tab) => tab.show);
  const isActive = (href: string) => (href === base ? pathname === base || pathname.startsWith(`${base}/criteria`) : pathname.startsWith(href));
  const p = assessment.progress;
  const notApproved = p.asked - p.approved;
  const permissionMissing = assessment.permissionRequired && !assessment.permissionRef;
  return (
    <AssessmentContext.Provider value={{ ...data.data, library: library.data?.library ?? null, reload: data.reload }}>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">
            {assessment.cycleType === "full" ? ta("full") : ta("interim")} · {ta("library")} {assessment.libraryVersion} · {formatDate(assessment.startDate, locale)} – {formatDate(assessment.endDate, locale)}
          </p>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl text-ink">
            {assessment.title} <StatusBadge status={assessment.status} />
          </h1>
          {(parent || institution) && (
            <p className="mt-1 text-sm text-muted">
              {parent && <Link href={`/assessments/${parent.id}`} className="hover:underline">{t("parent", { title: parent.title })}</Link>}
              {parent && institution && " · "}
              {institution?.name}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {can("assessments.manage") && assessment.status === "in-progress" && (
            <>
              <Button variant="secondary" icon={CirclePause} disabled={busy} onClick={() => void act("suspend")}>{t("suspend")}</Button>
              <Button icon={Send} disabled={busy || notApproved > 0} onClick={() => void act("submit")} title={notApproved > 0 ? t("submitBlocked", { count: notApproved }) : undefined}>
                {t("submit")}
              </Button>
            </>
          )}
          {can("assessments.manage") && assessment.status === "suspended" && (
            <Button icon={CirclePlay} disabled={busy} onClick={() => void act("resume")}>{t("resume")}</Button>
          )}
          {can("signoff.decide") && assessment.status === "submitted" && (
            <Button icon={BadgeCheck} onClick={() => setDialog("signoff")}>{t("signoff")}</Button>
          )}
          {can("assessments.manage") && assessment.status === "signed-off" && (
            <Button icon={Lock} onClick={() => setDialog("close")}>{t("closeIt")}</Button>
          )}
        </div>
      </div>

      <div className="mb-5 flex flex-col gap-3">
        <ErrorBox error={actionError} />
        {assessment.status === "in-progress" && notApproved > 0 && can("assessments.manage") && <p className="text-xs text-muted">{t("submitBlocked", { count: notApproved })}</p>}
        {assessment.status === "suspended" && <Notice tone="warn">{t("suspendedNote")}</Notice>}
        {assessment.status === "submitted" && <Notice>{t("submittedNote")}</Notice>}
        {assessment.status === "in-progress" && assessment.signoffNote && <Notice tone="warn">{t("returnedNote", { note: assessment.signoffNote })}</Notice>}
        {assessment.status === "signed-off" && <Notice tone="ok">{t("signedOffNote")}</Notice>}
        {assessment.status === "closed" && <Notice>{t("closedNote")}</Notice>}
        {assessment.permissionRequired && assessment.permissionRef && <p className="text-xs text-muted">{t("permissionRecorded", { reference: assessment.permissionRef })}</p>}
        {permissionMissing && assessment.status === "in-progress" && (
          <Notice tone="warn">
            <p>{t("permissionNeeded")}</p>
            {can("permission.record") && (
              <form
                className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end"
                onSubmit={(e) => {
                  e.preventDefault();
                  void act("permission", { reference: permissionRef });
                }}
              >
                <Field label={t("permissionRef")} htmlFor="permissionRef" hint={t("permissionRefHint")} className="flex-1">
                  <Input id="permissionRef" compact value={permissionRef} onChange={(e) => setPermissionRef(e.target.value)} />
                </Field>
                <Button type="submit" disabled={busy || permissionRef.trim().length < 3}>{t("recordPermission")}</Button>
              </form>
            )}
          </Notice>
        )}
      </div>

      {can("entries.read") && (
        <dl className="mb-5 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
          {[
            [t("asked"), p.asked],
            [t("answered"), p.answered],
            [t("awaiting"), p.awaitingReview],
            [t("returned"), p.returned],
            [t("approved"), p.approved],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-[var(--radius-control)] border border-line bg-white px-3 py-2">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}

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
        open={dialog === "signoff"}
        onClose={() => setDialog(null)}
        title={t("signoff")}
        footer={
          <>
            <Button variant="danger" icon={Undo2} disabled={busy || !note.trim()} onClick={() => void act("signoff", { decision: "return", note })}>{t("returnIt")}</Button>
            <Button icon={BadgeCheck} disabled={busy} onClick={() => void act("signoff", { decision: "sign-off", note })}>{t("signoff")}</Button>
          </>
        }
      >
        <Field label={t("signoffNote")} htmlFor="signoffNote" hint={t("signoffNoteHint")}>
          <Textarea id="signoffNote" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </Modal>
      <Modal
        open={dialog === "close"}
        onClose={() => setDialog(null)}
        title={t("closeIt")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>{tApp("cancel")}</Button>
            <Button icon={Lock} disabled={busy} onClick={() => void act("close")}>{t("closeIt")}</Button>
          </>
        }
      >
        <p className="text-sm leading-6">{t("closeConfirm")}</p>
      </Modal>
    </AssessmentContext.Provider>
  );
}
