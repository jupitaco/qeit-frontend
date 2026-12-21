"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ListPlus, PenLine, Plus, Sparkles, Wand2 } from "lucide-react";
import { Badge, Button, EmptyState, Field, Input, Modal, Section, Select, Textarea } from "@/components/ui";
import { ErrorBox, Loading, Notice, StatusBadge } from "@/components/common";
import { call } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import type { Action } from "@/lib/types";

type Draft = {
  dimensionCode: string; gapSummary: string; ownerName: string; raciRole: "" | "R" | "A" | "C" | "I"; responsible: string; accountable: string; consulted: string; informed: string;
  targetDate: string; playbookRef: string; effortHours: string; status: Action["status"];
};
const fromAction = (a: Action | null, dimensionCode = ""): Draft => ({
  dimensionCode: a?.dimensionCode ?? dimensionCode,
  gapSummary: a?.gapSummary ?? "",
  ownerName: a?.ownerName ?? "",
  raciRole: a?.raciRole ?? "",
  responsible: a?.raci?.responsible ?? "",
  accountable: a?.raci?.accountable ?? "",
  consulted: a?.raci?.consulted ?? "",
  informed: a?.raci?.informed ?? "",
  targetDate: a?.targetDate ?? "",
  playbookRef: a?.playbookRef ?? "",
  effortHours: a?.effortHours === null || a?.effortHours === undefined ? "" : String(a.effortHours),
  status: a?.status ?? "open",
});

/**
 * The corrective action plan. Generated actions take their action text, owner, RACI, target date and playbook
 * reference from the corrective-action templates (log #41); every field stays editable.
 */
export default function ActionsPage() {
  const t = useTranslations("actions");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { assessment, library, can } = useAssessment();
  const list = useCall("listActions", { params: { id: assessment.id } });
  const [editing, setEditing] = useState<Action | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(fromAction(null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const manage = can("actions.manage") && assessment.status !== "closed";
  if (list.loading && !list.data) return <Loading />;
  const items = list.data?.items ?? [];
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await list.reload();
      return true;
    } catch (e) {
      setError(e as Error);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const open = (a: Action | "new") => {
    setDraft(fromAction(a === "new" ? null : a, library.dimensions[0]?.code));
    setEditing(a);
  };
  const save = async () => {
    const raci = draft.responsible && draft.accountable ? { responsible: draft.responsible, accountable: draft.accountable, consulted: draft.consulted || null, informed: draft.informed || null } : null;
    const body = {
      dimensionCode: draft.dimensionCode,
      gapSummary: draft.gapSummary,
      ownerName: draft.ownerName || null,
      raciRole: draft.raciRole || null,
      raci,
      targetDate: draft.targetDate || null,
      playbookRef: draft.playbookRef || null,
      effortHours: draft.effortHours ? Number(draft.effortHours) : null,
      status: draft.status,
    };
    const ok = await run(() => (editing === "new" ? call("createAction", { params: { id: assessment.id }, body }) : call("updateAction", { params: { id: assessment.id, actionId: (editing as Action).id }, body })));
    if (ok) setEditing(null);
  };
  const dimName = (code: string) => library.dimensions.find((d) => d.code === code)?.name ?? "";
  return (
    <div className="flex flex-col gap-5">
      <ErrorBox error={error} />
      {note && <Notice tone="ok">{note}</Notice>}
      {manage && (
        <div className="flex flex-wrap gap-2">
          <Button icon={Wand2} disabled={busy} onClick={() => void run(async () => setNote(t("generated", { count: (await call("generateActions", { params: { id: assessment.id }, body: {} })).items.length })))}>{t("generate")}</Button>
          <Button variant="secondary" icon={ListPlus} disabled={busy} onClick={() => void run(async () => setNote(t("carried", { count: (await call("carryForwardActions", { params: { id: assessment.id }, body: {} })).items.length })))}>{t("carryForward")}</Button>
          <Button variant="secondary" icon={Plus} onClick={() => open("new")}>{t("add")}</Button>
        </div>
      )}
      <p className="text-sm text-muted">{t("templatesNote")}</p>
      {items.length === 0 ? (
        <EmptyState icon={Sparkles} title={t("empty")} body={t("emptyBody")} />
      ) : (
        <Section title={t("title")}>
          <ul className="flex flex-col divide-y divide-line/70">
            {items.map((a) => (
              <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium">
                    {a.priorityRank && <span className="text-muted">{a.priorityRank}. </span>}
                    {a.dimensionCode} {dimName(a.dimensionCode)} <StatusBadge status={a.status} />
                    {a.carriedFromActionId && <Badge tone="neutral" className="ml-2">{t("carriedFrom", { status: a.carriedFromStatus ?? "—" })}</Badge>}
                  </p>
                  <p className="mt-1 whitespace-pre-line leading-6">{a.gapSummary}</p>
                  <p className="mt-1 text-xs text-muted">
                    {t("owner")}: {a.ownerName ?? t("noOwner")}{a.ownerInstitution && ` (${a.ownerInstitution.name})`}
                    {a.raciRole && ` · ${t("raciRole")}: ${a.raciRole}`}
                    {a.targetDate && ` · ${t("target")}: ${formatDate(a.targetDate, locale)}`}
                    {a.playbookRef && ` · ${t("playbook")}: ${a.playbookRef}`}
                    {a.effortHours !== null && ` · ${t("effort", { hours: a.effortHours })}`}
                  </p>
                  {a.raci && (
                    <p className="mt-1 text-xs text-muted">
                      R: {a.raci.responsible} · A: {a.raci.accountable}{a.raci.consulted && ` · C: ${a.raci.consulted}`}{a.raci.informed && ` · I: ${a.raci.informed}`}
                    </p>
                  )}
                </div>
                {manage && <Button size="sm" variant="secondary" icon={PenLine} onClick={() => open(a)}>{t("edit")}</Button>}
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? t("add") : t("edit")}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>{tApp("cancel")}</Button>
            <Button disabled={busy || draft.gapSummary.trim().length < 3} onClick={() => void save()}>{tApp("save")}</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("dimension")} htmlFor="a-dim">
              <Select id="a-dim" value={draft.dimensionCode} onChange={(e) => setDraft((d) => ({ ...d, dimensionCode: e.target.value }))}>
                {library.dimensions.map((d) => <option key={d.code} value={d.code}>{d.code} {d.name}</option>)}
              </Select>
            </Field>
            <Field label={t("status")} htmlFor="a-status">
              <Select id="a-status" value={draft.status} onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value as Action["status"] }))}>
                {(["open", "in_progress", "done", "dropped"] as const).map((s) => <option key={s} value={s}>{t(`statuses.${s}`)}</option>)}
              </Select>
            </Field>
          </div>
          <Field label={t("gap")} htmlFor="a-gap">
            <Textarea id="a-gap" rows={4} value={draft.gapSummary} onChange={(e) => setDraft((d) => ({ ...d, gapSummary: e.target.value }))} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={t("owner")} htmlFor="a-owner">
              <Input id="a-owner" compact value={draft.ownerName} onChange={(e) => setDraft((d) => ({ ...d, ownerName: e.target.value }))} />
            </Field>
            <Field label={t("raciRole")} htmlFor="a-role">
              <Select id="a-role" compact value={draft.raciRole} onChange={(e) => setDraft((d) => ({ ...d, raciRole: e.target.value as Draft["raciRole"] }))}>
                <option value="">—</option>
                {(["R", "A", "C", "I"] as const).map((r) => <option key={r} value={r}>{t(`raci.${r}`)}</option>)}
              </Select>
            </Field>
            <Field label={t("target")} htmlFor="a-target">
              <Input id="a-target" compact type="date" value={draft.targetDate} onChange={(e) => setDraft((d) => ({ ...d, targetDate: e.target.value }))} />
            </Field>
          </div>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="mb-1 text-sm font-medium">{t("raciTitle")}</legend>
            {(["responsible", "accountable", "consulted", "informed"] as const).map((k) => (
              <Field key={k} label={t(`raciFields.${k}`)} htmlFor={`a-${k}`}>
                <Input id={`a-${k}`} compact value={draft[k]} onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))} />
              </Field>
            ))}
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("playbook")} htmlFor="a-playbook">
              <Input id="a-playbook" compact value={draft.playbookRef} onChange={(e) => setDraft((d) => ({ ...d, playbookRef: e.target.value }))} />
            </Field>
            <Field label={t("effortHours")} htmlFor="a-effort">
              <Input id="a-effort" compact inputMode="numeric" value={draft.effortHours} onChange={(e) => setDraft((d) => ({ ...d, effortHours: e.target.value.replace(/\D/g, "") }))} />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}
