"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { PenLine, Settings2 } from "lucide-react";
import { Button, Field, Input, Modal, Select } from "./ui";
import { ErrorBox, Loading } from "./common";
import { call } from "@/lib/api";
import { useCall } from "@/lib/use-api";

type Form = {
  title: string; cycleLabel: string; startDate: string; endDate: string; mode: "assessment" | "self_assessment"; scope: "ecosystem" | "participant";
  participantInstitutionId: string; libraryVersionId: string; weightSetId: string; scoringConfigId: string; reviewMode: "maker_checker" | "single"; language: "en" | "fr" | "pt";
};

/**
 * Edits an assessment's setup while it is a draft: title, period, kind, scope, and the library, weights and scoring
 * rules it is fixed to. Reads the assessment afresh before editing, so nobody saves over a newer change.
 */
export function EditSetup({ assessmentId, onSaved, trigger = "button" }: { assessmentId: string; onSaved: () => Promise<void>; trigger?: "button" | "link" }) {
  const t = useTranslations("assessments");
  const ts = useTranslations("setup");
  const tApp = useTranslations("app");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const libraries = useCall("listLibraryVersions", open ? {} : null);
  const weights = useCall("listWeightSets", open ? {} : null);
  const configs = useCall("listScoringConfigs", open ? {} : null);
  const institutions = useCall("listInstitutions", open ? {} : null);
  const start = async () => {
    setOpen(true);
    setForm(null);
    setError(null);
    try {
      const a = await call("getAssessment", { params: { id: assessmentId } });
      setForm({
        title: a.title, cycleLabel: a.cycleLabel ?? "", startDate: a.startDate ?? "", endDate: a.endDate ?? "", mode: a.mode, scope: a.scope,
        participantInstitutionId: a.participantInstitution?.id ?? "", libraryVersionId: a.libraryVersion.id, weightSetId: a.weightSet.id, scoringConfigId: a.scoringConfig.id,
        reviewMode: a.reviewMode, language: a.language,
      });
    } catch (e) {
      setError(e as Error);
    }
  };
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));
  const library = libraries.data?.items.find((l) => l.id === form?.libraryVersionId);
  const weightSets = (weights.data?.items ?? []).filter((w) => !library || w.libraryKey === library.libraryKey);
  const save = async () => {
    if (!form) return;
    setBusy(true);
    setError(null);
    try {
      await call("updateAssessment", {
        params: { id: assessmentId },
        body: {
          title: form.title, cycleLabel: form.cycleLabel.trim() || null, startDate: form.startDate, endDate: form.endDate, mode: form.mode, scope: form.scope,
          participantInstitutionId: form.scope === "participant" ? form.participantInstitutionId || null : null,
          libraryVersionId: form.libraryVersionId, weightSetId: form.weightSetId, scoringConfigId: form.scoringConfigId, reviewMode: form.reviewMode, language: form.language,
        },
      });
      await onSaved();
      setOpen(false);
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {trigger === "link" ? (
        <button type="button" onClick={() => void start()} className="inline-flex items-center gap-1.5 self-start rounded-md text-sm text-ink hover:text-primary">
          <PenLine size={16} aria-hidden /> {ts("edit")}
        </button>
      ) : (
        <Button variant="secondary" icon={Settings2} onClick={() => void start()}>{ts("edit")}</Button>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={ts("edit")}
        description={ts("intro")}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{tApp("cancel")}</Button>
            <Button disabled={busy || !form || form.title.trim().length < 3 || !form.startDate || !form.endDate || (form.scope === "participant" && !form.participantInstitutionId)} onClick={() => void save()}>{tApp("save")}</Button>
          </>
        }
      >
        <ErrorBox error={error} />
        {!form ? (
          !error && <Loading />
        ) : (
          <div className="flex flex-col gap-4">
            <Field label={t("titleField")} htmlFor="setup-title">
              <Input id="setup-title" value={form.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label={t("cycleLabel")} htmlFor="setup-cycle">
                <Input id="setup-cycle" value={form.cycleLabel} onChange={(e) => set("cycleLabel", e.target.value)} />
              </Field>
              <Field label={t("start")} htmlFor="setup-start">
                <Input id="setup-start" type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
              </Field>
              <Field label={t("end")} htmlFor="setup-end">
                <Input id="setup-end" type="date" value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("modeField")} htmlFor="setup-mode">
                <Select id="setup-mode" value={form.mode} onChange={(e) => set("mode", e.target.value as Form["mode"])}>
                  <option value="assessment">{t("mode.assessment")}</option>
                  <option value="self_assessment">{t("mode.self_assessment")}</option>
                </Select>
              </Field>
              <Field label={t("scopeField")} htmlFor="setup-scope">
                <Select id="setup-scope" value={form.scope} onChange={(e) => set("scope", e.target.value as Form["scope"])}>
                  <option value="ecosystem">{t("scope.ecosystem")}</option>
                  <option value="participant">{t("scope.participant")}</option>
                </Select>
              </Field>
              {form.scope === "participant" && (
                <Field label={t("participant")} htmlFor="setup-participant">
                  <Select id="setup-participant" value={form.participantInstitutionId} onChange={(e) => set("participantInstitutionId", e.target.value)}>
                    <option value="">{t("chooseParticipant")}</option>
                    {(institutions.data?.items ?? []).filter((i) => i.active && i.type === "participant").map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </Select>
                </Field>
              )}
              <Field label={t("libraryField")} htmlFor="setup-library">
                <Select id="setup-library" value={form.libraryVersionId} onChange={(e) => set("libraryVersionId", e.target.value)}>
                  {(libraries.data?.items ?? []).map((l) => <option key={l.id} value={l.id}>{l.frameworkName} {l.version}{l.label ? ` · ${l.label}` : ""}</option>)}
                </Select>
              </Field>
              <Field label={t("weightsField")} htmlFor="setup-weights" hint={t("nonStandardWeights")}>
                <Select id="setup-weights" value={form.weightSetId} onChange={(e) => set("weightSetId", e.target.value)}>
                  {weightSets.map((w) => <option key={w.id} value={w.id}>{w.key} {w.version}{w.isDefault ? ` · ${t("standardWeights")}` : ""}</option>)}
                </Select>
              </Field>
              <Field label={t("scoringField")} htmlFor="setup-scoring">
                <Select id="setup-scoring" value={form.scoringConfigId} onChange={(e) => set("scoringConfigId", e.target.value)}>
                  {(configs.data?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.key} {c.version}{c.isDefault ? ` · ${t("programmeRules")}` : ""}</option>)}
                </Select>
              </Field>
              <Field label={t("reviewMode")} htmlFor="setup-review">
                <Select id="setup-review" value={form.reviewMode} onChange={(e) => set("reviewMode", e.target.value as Form["reviewMode"])}>
                  <option value="maker_checker">{t("review.maker_checker")}</option>
                  <option value="single">{t("review.single")}</option>
                </Select>
              </Field>
              <Field label={t("languageField")} htmlFor="setup-language">
                <Select id="setup-language" value={form.language} onChange={(e) => set("language", e.target.value as Form["language"])}>
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                  <option value="pt">Português</option>
                </Select>
              </Field>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
