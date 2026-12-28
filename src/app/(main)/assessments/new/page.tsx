"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button, ButtonLink, Fact, Field, Input, PageHeader, Section, Select } from "@/components/ui";
import { ErrorBox, Notice, PageSkeleton } from "@/components/common";
import { call } from "@/lib/api";
import { today } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import { useSession } from "@/lib/session";

/** POST /assessments: pins the library, weight set and scoring rules (the defaults unless chosen). */
export default function NewAssessmentPage() {
  const t = useTranslations("assessments");
  const tApp = useTranslations("app");
  const tn = useTranslations("newAssessment");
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
  if (libraries.loading || weights.loading || configs.loading) return <PageSkeleton />;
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
  const valid = form.title.trim().length >= 3 && Boolean(form.startDate) && Boolean(form.endDate) && (form.scope !== "participant" || Boolean(form.participantInstitutionId));
  const defaultLibrary = libraries.data?.items.find((l) => l.isDefault);
  const shownLibrary = library ?? defaultLibrary;
  const chosenConfig = configs.data?.items.find((c) => c.id === form.scoringConfigId);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t("createTitle")}
        description={t("createIntro")}
        actions={
          <>
            <ButtonLink href="/assessments" variant="secondary">
              {tApp("cancel")}
            </ButtonLink>
            <Button type="submit" form="new-assessment" icon={Plus} disabled={busy || !valid}>
              {t("create")}
            </Button>
          </>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_350px]">
        <form id="new-assessment" onSubmit={submit} className="flex min-w-0 flex-col gap-4">
          <ErrorBox error={error} />
          <Section variant="form" title={tn("cycle")} description={tn("cycleIntro")}>
            <div className="flex flex-col gap-4">
              <Field label={t("titleField")} htmlFor="title" hint={t("titleHint")}>
                <Input id="title" required minLength={3} value={form.title} onChange={(e) => set("title", e.target.value)} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label={t("start")} htmlFor="start">
                  <Input id="start" type="date" required value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
                </Field>
                <Field label={t("end")} htmlFor="end">
                  <Input id="end" type="date" required min={form.startDate || undefined} value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
                </Field>
                <Field label={`${t("cycleLabel")} (${tApp("optional").toLowerCase()})`} htmlFor="cycle" hint={t("cycleLabelHint")}>
                  <Input id="cycle" value={form.cycleLabel} onChange={(e) => set("cycleLabel", e.target.value)} />
                </Field>
              </div>
            </div>
          </Section>
          <Section variant="form" title={tn("modeScope")}>
            <div className="flex flex-col gap-4">
              <RadioCards
                legend={tn("mode")}
                name="mode"
                value={form.mode}
                onChange={(v) => set("mode", v)}
                options={[
                  { value: "assessment", label: t("mode.assessment"), hint: tn("modeAssessment") },
                  { value: "self_assessment", label: t("mode.self_assessment"), hint: tn("modeSelf") },
                ]}
              />
              <RadioCards
                legend={t("scopeField")}
                name="scope"
                value={form.scope}
                onChange={(v) => set("scope", v)}
                options={[
                  { value: "ecosystem", label: tn("ecosystem"), hint: tn("ecosystemHint") },
                  { value: "participant", label: tn("participant"), hint: tn("participantHint") },
                ]}
              />
              <Field label={tn("institution")} htmlFor="participant" hint={tn("institutionHint")}>
                <Select id="participant" disabled={form.scope !== "participant"} required={form.scope === "participant"} value={form.participantInstitutionId} onChange={(e) => set("participantInstitutionId", e.target.value)}>
                  <option value="">{t("chooseParticipant")}</option>
                  {(institutions.data?.items ?? []).filter((i) => i.active).map((i) => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </Select>
              </Field>
            </div>
          </Section>
          <Section variant="form" title={t("configuration")} description={tn("configIntro")}>
            <div className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={tn("libraryVersion")} htmlFor="library" hint={shownLibrary ? t("libraryHint", { dimensions: shownLibrary.dimensionCount, criteria: shownLibrary.criterionCount }) : undefined}>
                  <Select id="library" value={form.libraryVersionId} onChange={(e) => setForm((f) => ({ ...f, libraryVersionId: e.target.value, weightSetId: "" }))}>
                    <option value="">{t("defaultOption", { name: defaultLibrary ? `${defaultLibrary.libraryKey} ${defaultLibrary.version}${defaultLibrary.status === "demo" ? " · DEMO" : ""}` : "—" })}</option>
                    {libraries.data?.items.filter((l) => l.status !== "retired" && l.status !== "deprecated").map((l) => (
                      <option key={l.id} value={l.id}>{l.libraryKey} {l.version}{l.status === "demo" ? " · DEMO" : ""}</option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("weightsField")} htmlFor="weights" hint={tn("weightsHint")}>
                  <Select id="weights" value={form.weightSetId} onChange={(e) => set("weightSetId", e.target.value)}>
                    <option value="">{t("standardWeights")}</option>
                    {weightSets.map((w) => (
                      <option key={w.id} value={w.id}>{w.key} {w.version}{w.description ? ` · ${w.description}` : ""}</option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("scoringField")} htmlFor="scoring" hint={t("scoringHint")}>
                  <Select id="scoring" value={form.scoringConfigId} onChange={(e) => set("scoringConfigId", e.target.value)}>
                    <option value="">{t("programmeRules")}</option>
                    {configs.data?.items.map((c) => (
                      <option key={c.id} value={c.id}>{c.key} {c.version}{c.description ? ` · ${c.description}` : ""}</option>
                    ))}
                  </Select>
                </Field>
                <Field label={t("languageField")} htmlFor="language" hint={tn("languageHint")}>
                  <Select id="language" value={form.language} onChange={(e) => set("language", e.target.value as typeof form.language)}>
                    <option value="en">English</option>
                    <option value="fr">Français</option>
                    <option value="pt">Português</option>
                  </Select>
                </Field>
              </div>
              {chosenWeights && chosenWeights.key !== "equal" && <Notice tone="warn">{t("nonStandardWeights")}</Notice>}
              <RadioCards
                legend={tn("reviewMode")}
                name="review"
                value={form.reviewMode}
                onChange={(v) => set("reviewMode", v)}
                hint={tn("reviewDefault")}
                options={[
                  { value: "maker_checker", label: tn("makerChecker"), hint: tn("makerCheckerHint") },
                  { value: "single", label: tn("single"), hint: tn("singleHint") },
                ]}
              />
            </div>
          </Section>
        </form>
        <div className="flex min-w-0 flex-col gap-4">
          <Section title={tn("pinned")}>
            <div className="flex flex-col gap-2">
              <Fact label={tn("libraryVersion")} value={shownLibrary ? `${shownLibrary.libraryKey} ${shownLibrary.version}` : "—"} />
              <Fact label={tn("questionVersion")} value={shownLibrary?.questionVersion ?? "—"} />
              <Fact label={tn("weightSet")} value={chosenWeights ? `${chosenWeights.key} ${chosenWeights.version}` : tn("standardShort")} />
              <Fact label={tn("scoringConfig")} value={chosenConfig ? `${chosenConfig.key} ${chosenConfig.version}` : tn("programmeShort")} />
            </div>
          </Section>
          {shownLibrary?.status === "demo" && (
            <Notice tone="warn" title={tn("demoTitle")}>
              {shownLibrary.label ?? tn("demoBody")}
            </Notice>
          )}
          <Notice>{tn("after")}</Notice>
        </div>
      </div>
    </div>
  );
}

/** Radio cards: each option a bordered card with its label and a one-line hint; the chosen one on a primary tint. */
function RadioCards<T extends string>({
  legend,
  name,
  value,
  onChange,
  options,
  hint,
}: {
  legend: string;
  name: string;
  value: T | "";
  onChange: (value: T) => void;
  options: { value: T; label: string; hint: string }[];
  hint?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-ink">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-control)] border px-3 py-2.5 ${value === o.value ? "border-primary bg-[#f3f5fb]" : "border-line bg-white hover:bg-subtle"}`}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-[3px] h-4 w-4 shrink-0 accent-[#172861]" />
            <span className="flex min-w-0 flex-col">
              <span className="text-sm leading-5 text-ink">{o.label}</span>
              <span className="text-xs leading-4 text-muted">{o.hint}</span>
            </span>
          </label>
        ))}
      </div>
      {hint && <p className="text-xs leading-4 text-muted">{hint}</p>}
    </fieldset>
  );
}
