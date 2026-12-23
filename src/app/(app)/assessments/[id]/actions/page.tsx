"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bot, Check, ListPlus, PenLine, Plus, Sparkles, Wand2, X } from "lucide-react";
import { Badge, Button, EmptyState, Field, Input, Modal, Section, Select, Textarea, PageHeader } from "@/components/ui";
import { ErrorBox, Loading, Notice, StatusBadge } from "@/components/common";
import { call } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import type { Action, AiSuggestion } from "@/lib/types";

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
  const drafts = useCall("listAiDrafts", can("actions.manage") ? { params: { id: assessment.id } } : null);
  const [accepting, setAccepting] = useState<AiSuggestion | null>(null);
  const [top, setTop] = useState(3);
  const [dismissing, setDismissing] = useState<string | null>(null);
  const [dismissReason, setDismissReason] = useState("");
  const draftsPending = (drafts.data?.items ?? []).some((d) => d.status === "queued" || d.status === "running");
  const reloadDrafts = drafts.reload;
  useEffect(() => {
    if (!draftsPending) return;
    const timer = setInterval(() => void reloadDrafts(), 3000);
    return () => clearInterval(timer);
  }, [draftsPending, reloadDrafts]);
  if (list.loading && !list.data) return <Loading />;
  const items = list.data?.items ?? [];
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await Promise.all([list.reload(), drafts.reload()]);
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
    setAccepting(null);
    setEditing(a);
  };
  /** A draft is reviewed in the same form as a new action; saving accepts it with the lead's edits (C11). */
  const openDraft = (s: AiSuggestion) => {
    if (!s.draft) return;
    setDraft({
      ...fromAction(null, s.draft.dimensionCode),
      gapSummary: `${s.draft.title}\n\n${s.draft.description}`,
      raciRole: s.draft.suggestedRaciRole ?? "",
      playbookRef: s.draft.playbookHint ?? "",
      effortHours: s.draft.suggestedEffortHours === null ? "" : String(s.draft.suggestedEffortHours),
    });
    setAccepting(s);
    setEditing("new");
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
    const ok = await run(() =>
      accepting
        ? call("acceptAiSuggestion", { params: { id: accepting.id }, body: { fields: ["action"], action: body } })
        : editing === "new"
          ? call("createAction", { params: { id: assessment.id }, body })
          : call("updateAction", { params: { id: assessment.id, actionId: (editing as Action).id }, body }),
    );
    if (ok) {
      setEditing(null);
      setAccepting(null);
    }
  };
  const dimName = (code: string) => library.dimensions.find((d) => d.code === code)?.name ?? "";
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t("title")}
        description={t("pageIntro", { count: items.length })}
        actions={
          manage ? (
            <>
              <Button variant="secondary" icon={Plus} onClick={() => open("new")}>{t("add")}</Button>
              <Button variant="secondary" icon={ListPlus} disabled={busy} onClick={() => void run(async () => setNote(t("carried", { count: (await call("carryForwardActions", { params: { id: assessment.id }, body: {} })).items.length })))}>{t("carryForward")}</Button>
              <Button icon={Wand2} disabled={busy} onClick={() => void run(async () => setNote(t("generated", { count: (await call("generateActions", { params: { id: assessment.id }, body: {} })).items.length })))}>{t("generate")}</Button>
            </>
          ) : undefined
        }
      />
      <ErrorBox error={error} />
      {note && <Notice tone="ok">{note}</Notice>}
      <p className="text-sm text-muted">{t("templatesNote")}</p>
      {can("actions.manage") && (
        <Section
          title={t("ai.title")}
          description={t("ai.intro")}
          action={
            manage ? (
              <div className="flex items-end gap-2">
                <Field label={t("ai.top")} htmlFor="ai-top">
                  <Select id="ai-top" compact value={String(top)} onChange={(e) => setTop(Number(e.target.value))}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
                  </Select>
                </Field>
                <Button size="sm" icon={Bot} disabled={busy || draftsPending} onClick={() => void run(async () => setNote(t("ai.queued", { count: (await call("draftActionsWithAi", { params: { id: assessment.id }, body: { top } })).queued })))}>{t("ai.draft")}</Button>
              </div>
            ) : undefined
          }
        >
          {(drafts.data?.items ?? []).length === 0 ? (
            <p className="text-sm text-muted">{t("ai.none")}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line/70">
              {drafts.data!.items.map((s) => (
                <li key={s.id} className="flex flex-col gap-2 py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="violet" icon={Bot}>{t(`ai.status.${s.status}`)}</Badge>
                    <span className="text-xs text-muted">{s.advisoryLabel} · {s.modelName} · {formatDate(s.createdAt, locale)}</span>
                  </div>
                  {s.draft && (
                    <div>
                      <p className="font-medium">{s.draft.dimensionCode} {dimName(s.draft.dimensionCode)}: {s.draft.title}</p>
                      <p className="mt-1 whitespace-pre-line leading-6">{s.draft.description}</p>
                      <p className="mt-1 text-xs text-muted">
                        {s.draft.suggestedRaciRole && `${t("raciRole")}: ${s.draft.suggestedRaciRole}`}
                        {s.draft.suggestedEffortHours !== null && ` · ${t("effort", { hours: s.draft.suggestedEffortHours })}`}
                        {s.draft.playbookHint && ` · ${t("playbook")}: ${s.draft.playbookHint}`}
                      </p>
                    </div>
                  )}
                  {s.note && <p className="text-muted">{s.note}</p>}
                  {s.error && <p className="text-danger">{s.error}</p>}
                  {s.decidedBy && <p className="text-xs text-muted">{t("ai.decided", { name: s.decidedBy.name })}</p>}
                  {manage && s.status === "done" && s.draft && (
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" icon={Check} onClick={() => openDraft(s)}>{t("ai.review")}</Button>
                      <Button size="sm" variant="ghost" icon={X} onClick={() => { setDismissing(s.id); setDismissReason(""); }}>{t("ai.dismiss")}</Button>
                    </div>
                  )}
                  {dismissing === s.id && (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                      <Field label={t("ai.dismissReason")} htmlFor={`d-${s.id}`} className="flex-1">
                        <Input id={`d-${s.id}`} compact value={dismissReason} onChange={(e) => setDismissReason(e.target.value)} />
                      </Field>
                      <Button size="sm" variant="danger" disabled={busy} onClick={() => void run(() => call("dismissAiSuggestion", { params: { id: s.id }, body: { reason: dismissReason.trim() || null } })).then((ok) => ok && setDismissing(null))}>{t("ai.dismiss")}</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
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
        title={accepting ? t("ai.acceptTitle") : editing === "new" ? t("add") : t("edit")}
        description={accepting ? t("ai.acceptIntro") : undefined}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>{tApp("cancel")}</Button>
            <Button disabled={busy || draft.gapSummary.trim().length < 3} onClick={() => void save()}>{accepting ? t("ai.accept") : tApp("save")}</Button>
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
