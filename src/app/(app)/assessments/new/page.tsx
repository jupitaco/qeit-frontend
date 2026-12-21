"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Play } from "lucide-react";
import { Button, Field, Input, PageHeader, Section, Select } from "@/components/ui";
import { ErrorBox, Loading, Notice } from "@/components/common";
import { call } from "@/lib/api";
import { today } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import { useSession } from "@/lib/session";

/** POST /assessments: pins the library, weight set and scoring rules (the defaults unless chosen). */
export default function NewAssessmentPage() {
  const t = useTranslations("assessments");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const router = useRouter();
  const { me } = useSession();
  const libraries = useCall("listLibraryVersions", {});
  const weights = useCall("listWeightSets", {});
  const configs = useCall("listScoringConfigs", {});
  const institutions = useCall("listInstitutions", {});
  const [form, setForm] = useState({
    title: "", cycleLabel: "", startDate: today(), endDate: "", mode: "assessment" as "assessment" | "self_assessment", scope: "ecosystem" as "ecosystem" | "participant",
    participantInstitutionId: "", libraryVersionId: "", weightSetId: "", scoringConfigId: "", reviewMode: "" as "" | "maker_checker" | "single", language: locale as "en" | "fr" | "pt",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  if (!me?.user.canLead) return <ErrorBox error={tApp("noAccess")} />;
  if (libraries.loading || weights.loading || configs.loading) return <Loading />;
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const library = libraries.data?.items.find((l) => l.id === form.libraryVersionId) ?? libraries.data?.items.find((l) => l.isDefault);
  const weightSets = (weights.data?.items ?? []).filter((w) => !library || w.libraryKey === library.libraryKey);
  const chosenWeights = weightSets.find((w) => w.id === form.weightSetId);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await call("createAssessment", {
        body: {
          title: form.title,
          cycleLabel: form.cycleLabel || null,
          startDate: form.startDate,
          endDate: form.endDate,
          mode: form.mode,
          scope: form.scope,
          participantInstitutionId: form.scope === "participant" ? form.participantInstitutionId || null : null,
          ...(form.libraryVersionId ? { libraryVersionId: form.libraryVersionId } : {}),
          ...(form.weightSetId ? { weightSetId: form.weightSetId } : {}),
          ...(form.scoringConfigId ? { scoringConfigId: form.scoringConfigId } : {}),
          ...(form.reviewMode ? { reviewMode: form.reviewMode } : {}),
          language: form.language,
        },
      });
      router.push(`/assessments/${created.id}`);
    } catch (e) {
      setError(e as Error);
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader title={t("createTitle")} description={t("createIntro")} />
      <form onSubmit={submit} className="flex max-w-3xl flex-col gap-5">
        <ErrorBox error={error} />
        <Section>
          <div className="flex flex-col gap-4">
            <Field label={t("titleField")} htmlFor="title" hint={t("titleHint")}>
              <Input id="title" required minLength={3} value={form.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={t("cycleLabel")} htmlFor="cycle" hint={t("cycleLabelHint")}>
                <Input id="cycle" value={form.cycleLabel} onChange={(e) => set("cycleLabel", e.target.value)} />
              </Field>
              <Field label={t("start")} htmlFor="start">
                <Input id="start" type="date" required value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
              </Field>
              <Field label={t("end")} htmlFor="end">
                <Input id="end" type="date" required min={form.startDate || undefined} value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
              </Field>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">{t("modeField")}</legend>
              {(["assessment", "self_assessment"] as const).map((mode) => (
                <label key={mode} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${form.mode === mode ? "border-primary bg-primary-soft" : "border-line"}`}>
                  <input type="radio" name="mode" value={mode} checked={form.mode === mode} onChange={() => set("mode", mode)} className="mt-1 accent-[#172861]" />
                  <span>
                    <span className="block text-sm font-medium">{t(`mode.${mode}`)}</span>
                    <span className="block text-sm text-muted">{t(`modeHint.${mode}`)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("scopeField")} htmlFor="scope">
                <Select id="scope" value={form.scope} onChange={(e) => set("scope", e.target.value as "ecosystem" | "participant")}>
                  <option value="ecosystem">{t("scope.ecosystem")}</option>
                  <option value="participant">{t("scope.participant")}</option>
                </Select>
              </Field>
              {form.scope === "participant" && (
                <Field label={t("participant")} htmlFor="participant">
                  <Select id="participant" required value={form.participantInstitutionId} onChange={(e) => set("participantInstitutionId", e.target.value)}>
                    <option value="">{t("chooseParticipant")}</option>
                    {(institutions.data?.items ?? []).filter((i) => i.active).map((i) => (
                      <option key={i.id} value={i.id}>{i.name}</option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
          </div>
        </Section>
        <Section title={t("configuration")} description={t("configurationIntro")}>
          <div className="flex flex-col gap-4">
            <Field label={t("libraryField")} htmlFor="library" hint={library ? t("libraryHint", { dimensions: library.dimensionCount, criteria: library.criterionCount }) : undefined}>
              <Select id="library" value={form.libraryVersionId} onChange={(e) => setForm((f) => ({ ...f, libraryVersionId: e.target.value, weightSetId: "" }))}>
                <option value="">{t("defaultOption", { name: libraries.data?.items.find((l) => l.isDefault)?.version ?? "—" })}</option>
                {libraries.data?.items.filter((l) => l.status !== "retired" && l.status !== "deprecated").map((l) => (
                  <option key={l.id} value={l.id}>{l.libraryKey}@{l.version}{l.label ? " · DEMO" : ""}</option>
                ))}
              </Select>
            </Field>
            {library?.label && <Notice tone="warn">{library.label}</Notice>}
            <Field label={t("weightsField")} htmlFor="weights" hint={t("weightsHint")}>
              <Select id="weights" value={form.weightSetId} onChange={(e) => set("weightSetId", e.target.value)}>
                <option value="">{t("standardWeights")}</option>
                {weightSets.map((w) => (
                  <option key={w.id} value={w.id}>{w.key}@{w.version}{w.description ? ` · ${w.description}` : ""}</option>
                ))}
              </Select>
            </Field>
            {chosenWeights && chosenWeights.key !== "equal" && <Notice tone="warn">{t("nonStandardWeights")}</Notice>}
            <Field label={t("scoringField")} htmlFor="scoring" hint={t("scoringHint")}>
              <Select id="scoring" value={form.scoringConfigId} onChange={(e) => set("scoringConfigId", e.target.value)}>
                <option value="">{t("programmeRules")}</option>
                {configs.data?.items.map((c) => (
                  <option key={c.id} value={c.id}>{c.key}@{c.version}{c.description ? ` · ${c.description}` : ""}</option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("reviewMode")} htmlFor="review">
                <Select id="review" value={form.reviewMode} onChange={(e) => set("reviewMode", e.target.value as typeof form.reviewMode)}>
                  <option value="">{t("reviewDefault")}</option>
                  <option value="maker_checker">{t("review.maker_checker")}</option>
                  <option value="single">{t("review.single")}</option>
                </Select>
              </Field>
              <Field label={t("languageField")} htmlFor="language" hint={t("languageHint")}>
                <Select id="language" value={form.language} onChange={(e) => set("language", e.target.value as typeof form.language)}>
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                  <option value="pt">Português</option>
                </Select>
              </Field>
            </div>
          </div>
        </Section>
        <div>
          <Button type="submit" size="lg" icon={Play} disabled={busy || form.title.trim().length < 3 || !form.startDate || !form.endDate || (form.scope === "participant" && !form.participantInstitutionId)}>
            {t("create")}
          </Button>
        </div>
      </form>
    </>
  );
}
