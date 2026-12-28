"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Bot, Save, ShieldCheck } from "lucide-react";
import { Badge, Button, Checkbox, Field, Input, PageHeader, Section, Select, Textarea, ButtonLink } from "@/components/ui";
import { ErrorBox, Loading, Notice } from "@/components/common";
import { call } from "@/lib/api";
import { useCall } from "@/lib/use-api";
import { useSession } from "@/lib/session";
import type { Settings } from "@/lib/types";

/** Workspace settings (IT administrators). Each section saves only its own keys; every change is audited. */
export default function SettingsPage() {
  const t = useTranslations("settings");
  const tShell = useTranslations("shell");
  const tApp = useTranslations("app");
  const { can } = useSession();
  const settings = useCall("getSettings", can("settings.manage") ? {} : null);
  const ai = useCall("getAiStatus", can("settings.manage") ? {} : null);
  const weightSets = useCall("listWeightSets", can("library.read") ? {} : null);
  const configs = useCall("listScoringConfigs", can("library.read") ? {} : null);
  const libraries = useCall("listLibraryVersions", can("library.read") ? {} : null);
  const [draft, setDraft] = useState<Settings | null>(null);
  const [capText, setCapText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    if (settings.data) {
      setDraft(settings.data);
      setCapText(JSON.stringify(settings.data.cap, null, 2));
    }
  }, [settings.data]);
  if (!can("settings.manage")) return <ErrorBox error={tApp("noAccess")} />;
  if (!draft) return settings.error ? <ErrorBox error={settings.error} onRetry={settings.reload} /> : <Loading />;
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));
  const save = async (section: string, keys: (keyof Settings)[], extra: Partial<Settings> = {}) => {
    setBusy(section);
    setError(null);
    setSaved(null);
    try {
      const body = Object.fromEntries(keys.map((k) => [k, extra[k] ?? draft[k]])) as Partial<Settings>;
      const next = await call("updateSettings", { body });
      setDraft(next);
      setCapText(JSON.stringify(next.cap, null, 2));
      setSaved(section);
      if (keys.includes("ai")) await ai.reload();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(null);
    }
  };
  const SaveButton = ({ section, keys, extra }: { section: string; keys: (keyof Settings)[]; extra?: () => Partial<Settings> }) => (
    <div className="flex items-center gap-3">
      <Button size="sm" icon={Save} disabled={busy !== null} onClick={() => {
        try {
          void save(section, keys, extra?.() ?? {});
        } catch (e) {
          setError(e as Error);
        }
      }}>
        {busy === section ? tApp("saving") : tApp("save")}
      </Button>
      {saved === section && <span className="text-xs text-muted">{tApp("saved")}</span>}
    </div>
  );
  const keysOfWeights = [...new Set((weightSets.data?.items ?? []).map((w) => w.key))];
  const keysOfConfigs = [...new Set((configs.data?.items ?? []).map((c) => c.key))];
  return (
    <>
      <PageHeader title={t("title")} description={t("intro")} actions={<><ButtonLink href="/ai" variant="secondary" icon={Bot}>{tShell("crumbs.ai")}</ButtonLink><ButtonLink href="/audit" variant="secondary" icon={ShieldCheck}>{tShell("crumbs.audit")}</ButtonLink></>} />
      <div className="flex max-w-4xl flex-col gap-5">
        <ErrorBox error={error} />

        <Section title={t("programme")} description={t("programmeIntro")}>
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("standardWeights")} htmlFor="std" hint={t("standardWeightsHint")}>
                <Select id="std" value={draft.weights.standard} onChange={(e) => set("weights", { ...draft.weights, standard: e.target.value })}>
                  {[...new Set([draft.weights.standard, ...keysOfWeights])].map((k) => <option key={k} value={k}>{k}</option>)}
                </Select>
              </Field>
              <div className="flex items-end pb-2">
                <Checkbox checked={draft.weights.allowNonStandard} onChange={(v) => set("weights", { ...draft.weights, allowNonStandard: v })}>{t("allowNonStandard")}</Checkbox>
              </div>
              <Field label={t("cadence")} htmlFor="cadence" hint={t("cadenceHint")}>
                <Select id="cadence" value={draft.cycle.cadence} onChange={(e) => set("cycle", { cadence: e.target.value as Settings["cycle"]["cadence"] })}>
                  <option value="annual">{t("cadences.annual")}</option>
                  <option value="semiannual">{t("cadences.semiannual")}</option>
                </Select>
              </Field>
              <Field label={t("effortTarget")} htmlFor="effort" hint={t("effortTargetHint")}>
                <Input id="effort" inputMode="decimal" value={String(draft.effortTargetHours)} onChange={(e) => set("effortTargetHours", Number(e.target.value) || draft.effortTargetHours)} />
              </Field>
              <Field label={t("defaultLibrary")} htmlFor="deflib" hint={t("defaultLibraryHint")}>
                <Select id="deflib" value={draft.defaults.libraryVersion ?? ""} onChange={(e) => set("defaults", { ...draft.defaults, libraryVersion: e.target.value || null })}>
                  <option value="">{t("highestVersion")}</option>
                  {libraries.data?.items.map((l) => <option key={l.id} value={`${l.libraryKey}@${l.version}`}>{l.libraryKey}@{l.version}</option>)}
                </Select>
              </Field>
              <Field label={t("defaultScoring")} htmlFor="defsc" hint={t("defaultScoringHint")}>
                <Select id="defsc" value={draft.defaults.scoringConfig} onChange={(e) => set("defaults", { ...draft.defaults, scoringConfig: e.target.value })}>
                  {[...new Set([draft.defaults.scoringConfig, ...keysOfConfigs])].map((k) => <option key={k} value={k}>{k}</option>)}
                </Select>
              </Field>
            </div>
            <SaveButton section="programme" keys={["weights", "cycle", "effortTargetHours", "defaults"]} />
          </div>
        </Section>

        <Section title={t("cap")} description={t("capIntro")}>
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              {draft.cap.source} · {t("templates", { count: draft.cap.templates.length })}
              {draft.cap.source.startsWith("DEMO") && <Badge tone="amber" className="ml-2">DEMO</Badge>}
            </p>
            <ul className="flex flex-col gap-1 text-xs text-muted">
              {draft.cap.templates.map((tpl, i) => (
                <li key={i}>
                  {tpl.match.dimension ? t("forDimension", { code: tpl.match.dimension }) : tpl.match.domain ? t("forDomain", { code: tpl.match.domain }) : t("forDefault")} · {tpl.owner ?? "—"} · {t("targetDays", { days: tpl.targetDays })}
                  {tpl.playbookRef && ` · ${tpl.playbookRef}`}
                </li>
              ))}
            </ul>
            <details>
              <summary className="cursor-pointer text-sm text-primary">{t("editJson")}</summary>
              <Field label={t("capJson")} htmlFor="cap" hint={t("capJsonHint")}>
                <Textarea id="cap" rows={16} className="font-mono text-xs" value={capText} onChange={(e) => setCapText(e.target.value)} />
              </Field>
              <div className="mt-2">
                <SaveButton section="cap" keys={["cap"]} extra={() => ({ cap: JSON.parse(capText) as Settings["cap"] })} />
              </div>
            </details>
          </div>
        </Section>

        <Section title={t("ai")} description={t("aiIntro")}>
          <div className="flex flex-col gap-3">
            {ai.data && (
              <Notice tone={ai.data.runtimeReachable && ai.data.modelPresent ? "ok" : "warn"}>
                <span className="flex items-center gap-2"><Bot size={16} aria-hidden /> {t("aiModel", { model: ai.data.model, provider: ai.data.provider })}</span>
                <span className="block text-xs">{ai.data.runtimeReachable ? (ai.data.modelPresent ? t("aiReady") : t("aiNoModel", { model: ai.data.model })) : t("aiUnreachable")}</span>
              </Notice>
            )}
            <Checkbox checked={draft.ai.enabled} onChange={(v) => set("ai", { ...draft.ai, enabled: v })}>{t("aiEnabled")}</Checkbox>
            <Checkbox checked={draft.ai.actionDrafts} onChange={(v) => set("ai", { ...draft.ai, actionDrafts: v })}>{t("aiDrafts")}</Checkbox>
            <SaveButton section="ai" keys={["ai"]} />
          </div>
        </Section>

        <Section title={t("governance")}>
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("authority")} htmlFor="authority">
                <Select id="authority" value={draft.jurisdiction.signoffAuthority} onChange={(e) => set("jurisdiction", { ...draft.jurisdiction, signoffAuthority: e.target.value as Settings["jurisdiction"]["signoffAuthority"] })}>
                  <option value="central_bank">{t("authorities.central_bank")}</option>
                  <option value="joint_committee">{t("authorities.joint_committee")}</option>
                </Select>
              </Field>
              <Field label={t("country")} htmlFor="country">
                <Input id="country" maxLength={2} value={draft.jurisdiction.countryCode ?? ""} onChange={(e) => set("jurisdiction", { ...draft.jurisdiction, countryCode: e.target.value.toUpperCase() || null })} />
              </Field>
              <Field label={t("reviewMode")} htmlFor="reviewMode">
                <Select id="reviewMode" value={draft.reviewDefaults.mode} onChange={(e) => set("reviewDefaults", { mode: e.target.value as Settings["reviewDefaults"]["mode"] })}>
                  <option value="maker_checker">{t("reviewModes.maker_checker")}</option>
                  <option value="single">{t("reviewModes.single")}</option>
                </Select>
              </Field>
              <Field label={t("importRule")} htmlFor="importRule">
                <Select id="importRule" value={draft.importConflictRule} onChange={(e) => set("importConflictRule", e.target.value as Settings["importConflictRule"])}>
                  {(["online_wins_and_report", "manual_all", "newer_wins"] as const).map((r) => <option key={r} value={r}>{t(`importRules.${r}`)}</option>)}
                </Select>
              </Field>
            </div>
            <Checkbox checked={draft.jurisdiction.permissionRequired} onChange={(v) => set("jurisdiction", { ...draft.jurisdiction, permissionRequired: v })}>{t("permissionRequired")}</Checkbox>
            <Checkbox checked={draft.allowCloseUnvalidated} onChange={(v) => set("allowCloseUnvalidated", v)}>{t("allowCloseUnvalidated")}</Checkbox>
            <Checkbox checked={draft.actionOwnersRequired} onChange={(v) => set("actionOwnersRequired", v)}>{t("actionOwnersRequired")}</Checkbox>
            <SaveButton section="governance" keys={["jurisdiction", "reviewDefaults", "importConflictRule", "allowCloseUnvalidated", "actionOwnersRequired"]} />
          </div>
        </Section>

        <Section title={t("workspace")}>
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-3">
              {(["en", "fr", "pt"] as const).map((l) => (
                <Field key={l} label={t("marking", { language: l.toUpperCase() })} htmlFor={`mark-${l}`}>
                  <Input id={`mark-${l}`} value={draft.confidentialityMarking[l]} onChange={(e) => set("confidentialityMarking", { ...draft.confidentialityMarking, [l]: e.target.value })} />
                </Field>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <NumberField label={t("maxUsers")} value={draft.maxConcurrentUsers} onChange={(v) => set("maxConcurrentUsers", v)} />
              <NumberField label={t("idleMinutes")} value={draft.session.idleMinutes} onChange={(v) => set("session", { ...draft.session, idleMinutes: v })} />
              <NumberField label={t("absoluteHours")} value={draft.session.absoluteHours} onChange={(v) => set("session", { ...draft.session, absoluteHours: v })} />
              <NumberField label={t("invitationHours")} value={draft.invitationExpiryHours} onChange={(v) => set("invitationExpiryHours", v)} />
              <NumberField label={t("resultsYears")} value={draft.retention.resultsYears} onChange={(v) => set("retention", { ...draft.retention, resultsYears: v })} />
              <NumberField label={t("evidenceYears")} value={draft.retention.evidenceYears} onChange={(v) => set("retention", { ...draft.retention, evidenceYears: v })} />
            </div>
            <Field label={t("defaultLanguage")} htmlFor="deflang">
              <Select id="deflang" value={draft.defaultLanguage} onChange={(e) => set("defaultLanguage", e.target.value as Settings["defaultLanguage"])}>
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="pt">Português</option>
              </Select>
            </Field>
            <SaveButton section="workspace" keys={["confidentialityMarking", "maxConcurrentUsers", "session", "invitationExpiryHours", "retention", "defaultLanguage"]} />
          </div>
        </Section>
      </div>
    </>
  );
}

function NumberField({ label, value, onChange }: { label: ReactNode; value: number; onChange: (v: number) => void }) {
  const id = `n-${String(label).replace(/\W+/g, "-")}`;
  return (
    <Field label={String(label)} htmlFor={id}>
      <Input id={id} inputMode="numeric" value={String(value)} onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "")) || 0)} />
    </Field>
  );
}
