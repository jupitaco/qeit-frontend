"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { BadgeCheck, CirclePause, CopyPlus, Lock, Send, ShieldCheck, Stamp } from "lucide-react";
import { Button, Field, Input, Modal, Textarea } from "./ui";
import { ErrorBox } from "./common";
import { call } from "@/lib/api";
import { criteriaOf, useAssessment, type LifecycleDialog } from "@/lib/assessment-context";
import { today } from "@/lib/format";
import { useSession } from "@/lib/session";

/** The dialogs that move an assessment through its cycle: suspend, submit for review, record permission, validate, sign off, close, interim update. */
export function LifecycleDialogs({ dialog, onClose }: { dialog: LifecycleDialog | null; onClose: () => void }) {
  const t = useTranslations("assessment");
  const ta = useTranslations("assessments");
  const tApp = useTranslations("app");
  const { me } = useSession();
  const { assessment, library, reload } = useAssessment();
  const id = assessment.id;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [statement, setStatement] = useState("");
  const [permission, setPermission] = useState({ reference: "", date: today() });
  const [interim, setInterim] = useState({ startDate: today(), endDate: "", changed: "" });
  useEffect(() => {
    setError(null);
    setStatement("");
  }, [dialog]);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      onClose();
      await reload();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const cancel = (
    <Button variant="secondary" onClick={onClose}>
      {tApp("cancel")}
    </Button>
  );
  return (
    <>
      <Modal
        open={dialog === "submit"}
        onClose={onClose}
        title={t("submitTitle")}
        footer={
          <>
            {cancel}
            <Button icon={Send} disabled={busy} onClick={() => void run(() => call("submitAssessmentForReview", { params: { id }, body: {} }))}>
              {t("submitForReview")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <ErrorBox error={error} />
          <p className="text-sm leading-6 text-muted">{t("submitBody")}</p>
        </div>
      </Modal>
      <Modal
        open={dialog === "suspend"}
        onClose={onClose}
        title={t("suspendTitle")}
        description={t("suspendBody")}
        footer={
          <>
            {cancel}
            <Button icon={CirclePause} disabled={busy} onClick={() => void run(() => call("suspendAssessment", { params: { id }, body: statement.trim() ? { reason: statement.trim() } : {} }))}>
              {t("suspend")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <ErrorBox error={error} />
          <Field label={`${t("reason")} (${tApp("optional").toLowerCase()})`} htmlFor="suspend-reason">
            <Textarea id="suspend-reason" value={statement} onChange={(e) => setStatement(e.target.value)} />
          </Field>
        </div>
      </Modal>
      <Modal
        open={dialog === "permission"}
        onClose={onClose}
        title={t("permissionTitle")}
        description={t("permissionIntro")}
        size="lg"
        footer={
          <>
            {cancel}
            <Button icon={ShieldCheck} disabled={busy || permission.reference.trim().length < 2 || !permission.date} onClick={() => void run(() => call("recordPermission", { params: { id }, body: permission }))}>
              {t("recordPermission")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <ErrorBox error={error} />
          <Field label={t("permissionRef")} htmlFor="permissionRef">
            <Input id="permissionRef" value={permission.reference} onChange={(e) => setPermission((v) => ({ ...v, reference: e.target.value }))} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("permissionDate")} htmlFor="permissionDate">
              <Input id="permissionDate" type="date" max={today()} value={permission.date} onChange={(e) => setPermission((v) => ({ ...v, date: e.target.value }))} />
            </Field>
            <Field label={t("recordedBy")} htmlFor="recordedBy">
              <Input id="recordedBy" value={me?.user.name ?? ""} readOnly className="bg-subtle" />
            </Field>
          </div>
        </div>
      </Modal>
      <Modal
        open={dialog === "validate" || dialog === "signoff"}
        onClose={onClose}
        title={dialog === "validate" ? t("validateTitle") : t("signoffTitle")}
        description={dialog === "validate" ? t("validateIntro") : t("signoffIntro")}
        footer={
          <>
            {cancel}
            <Button
              variant={dialog === "validate" ? "accent" : "primary"}
              icon={dialog === "validate" ? Stamp : BadgeCheck}
              disabled={busy || statement.trim().length < 3}
              onClick={() => void run(() => call(dialog === "validate" ? "validateAssessment" : "signoffAssessment", { params: { id }, body: { statement } }))}
            >
              {dialog === "validate" ? t("validate") : t("signoff")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <ErrorBox error={error} />
          <Field label={t("statement")} htmlFor="statement" hint={t("statementHint")}>
            <Textarea id="statement" value={statement} onChange={(e) => setStatement(e.target.value)} />
          </Field>
        </div>
      </Modal>
      <Modal
        open={dialog === "close"}
        onClose={onClose}
        title={t("closeTitle")}
        footer={
          <>
            {cancel}
            <Button icon={Lock} disabled={busy} onClick={() => void run(() => call("closeAssessment", { params: { id }, body: {} }))}>
              {t("closeIt")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <ErrorBox error={error} />
          <p className="text-sm leading-6 text-muted">{t("closeConfirm")}</p>
        </div>
      </Modal>
      <Modal
        open={dialog === "interim"}
        onClose={onClose}
        title={t("interimTitle")}
        description={t("interimIntro")}
        size="lg"
        footer={
          <>
            {cancel}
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
          <ErrorBox error={error} />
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
    </>
  );
}
