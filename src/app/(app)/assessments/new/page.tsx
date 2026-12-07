"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Play } from "lucide-react";
import { Button, Checkbox, Field, Input, PageHeader, Section, Select } from "@/components/ui";
import { ErrorBox, Loading } from "@/components/common";
import { api, type Assessment } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

type LibraryInfo = { versions: { version: string; publishedOn: string; note: string; dimensions: number; criteria: number }[]; latest: string };

export default function NewAssessmentPage() {
  const t = useTranslations("assessments");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const router = useRouter();
  const { can } = useSession();
  const libraries = useApi<LibraryInfo>("/library");
  const existing = useApi<{ assessments: Assessment[] }>("/assessments");
  const settings = useApi<{ settings: Record<string, unknown> }>("/settings");
  const institutions = useApi<{ institutions: { id: string; name: string }[] }>("/institutions");
  const [form, setForm] = useState({
    title: "", libraryVersion: "", cycleType: "full" as "full" | "interim", parentId: "", startDate: "", endDate: "",
    reviewMode: "maker-checker", permissionRequired: false, signoffBody: "central-bank", institutionId: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const s = settings.data?.settings;
    if (s) setForm((f) => ({ ...f, reviewMode: String(s["review.defaultMode"]), permissionRequired: Boolean(s["governance.permissionRequired"]), signoffBody: String(s["governance.signoffBody"]) }));
  }, [settings.data]);
  if (!can("assessments.create")) return <ErrorBox error={tApp("noAccess")} />;
  if (libraries.loading || existing.loading) return <Loading />;
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const parents = (existing.data?.assessments ?? []).filter((a) => a.cycleType === "full");
  const chosen = libraries.data?.versions.find((v) => v.version === form.libraryVersion);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { assessment } = await api<{ assessment: Assessment }>("/assessments", {
        body: {
          title: form.title, libraryVersion: form.libraryVersion, cycleType: form.cycleType, parentId: form.cycleType === "interim" ? form.parentId || null : null,
          startDate: form.startDate, endDate: form.endDate, reviewMode: form.reviewMode, permissionRequired: form.permissionRequired, signoffBody: form.signoffBody,
          institutionId: form.institutionId || null,
        },
      });
      router.push(`/assessments/${assessment.id}`);
    } catch (e) {
      setError((e as Error).message);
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
            <Field label={t("libraryField")} htmlFor="library" hint={chosen ? t("libraryHint", { dimensions: chosen.dimensions, criteria: chosen.criteria, date: formatDate(chosen.publishedOn, locale) }) : undefined}>
              <Select id="library" required value={form.libraryVersion} onChange={(e) => set("libraryVersion", e.target.value)}>
                <option value="">{t("chooseLibrary")}</option>
                {libraries.data?.versions.map((v) => (
                  <option key={v.version} value={v.version}>
                    {v.version}
                  </option>
                ))}
              </Select>
            </Field>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">{t("cycleField")}</legend>
              {(["full", "interim"] as const).map((type) => (
                <label key={type} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${form.cycleType === type ? "border-primary bg-primary-soft" : "border-line"}`}>
                  <input type="radio" name="cycleType" value={type} checked={form.cycleType === type} onChange={() => set("cycleType", type)} className="mt-1 accent-[#172861]" />
                  <span>
                    <span className="block text-sm font-medium">{t(type)}</span>
                    <span className="block text-sm text-muted">{t(`${type}Hint`)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {form.cycleType === "interim" && (
              <Field label={t("parentField")} htmlFor="parent" hint={parents.length ? undefined : t("noParent")}>
                <Select id="parent" required value={form.parentId} onChange={(e) => set("parentId", e.target.value)}>
                  <option value="">{t("chooseParent")}</option>
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </Select>
              </Field>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("start")} htmlFor="start">
                <Input id="start" type="date" required value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
              </Field>
              <Field label={t("end")} htmlFor="end">
                <Input id="end" type="date" required min={form.startDate || undefined} value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
              </Field>
            </div>
          </div>
        </Section>
        <Section>
          <div className="flex flex-col gap-4">
            <Field label={t("reviewMode")} htmlFor="review">
              <Select id="review" value={form.reviewMode} onChange={(e) => set("reviewMode", e.target.value)}>
                <option value="maker-checker">{t("maker-checker")}</option>
                <option value="single">{t("single")}</option>
              </Select>
            </Field>
            <Field label={t("signoffBody")} htmlFor="signoff">
              <Select id="signoff" value={form.signoffBody} onChange={(e) => set("signoffBody", e.target.value)}>
                {["central-bank", "joint-committee", "other"].map((b) => (
                  <option key={b} value={b}>{t(b)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("institution")} htmlFor="institution">
              <Select id="institution" value={form.institutionId} onChange={(e) => set("institutionId", e.target.value)}>
                <option value="">{t("noInstitution")}</option>
                {institutions.data?.institutions.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </Select>
            </Field>
            <Checkbox checked={form.permissionRequired} onChange={(v) => set("permissionRequired", v)}>{t("permission")}</Checkbox>
          </div>
        </Section>
        <div>
          <Button type="submit" size="lg" icon={Play} disabled={busy || !form.title || !form.libraryVersion || !form.startDate || !form.endDate || (form.cycleType === "interim" && !form.parentId)}>
            {t("create")}
          </Button>
        </div>
      </form>
    </>
  );
}
