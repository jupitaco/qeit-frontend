"use client";
import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MailPlus, RotateCw, Trash2, XCircle } from "lucide-react";
import { Button, Field, Input, Section, Select, PageHeader } from "@/components/ui";
import { ErrorBox, Loading, Notice, StatusBadge } from "@/components/common";
import { call } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import { AddExistingMember } from "@/components/add-member";
import type { AssessmentRole } from "@/lib/types";

const ROLES: AssessmentRole[] = ["assessment_lead", "criterion_owner", "quality_reviewer", "review_authority", "supervisor", "executive", "participant"];

/** Members and invitations. A criterion owner can be limited to some dimensions. */
export default function TeamPage() {
  const t = useTranslations("team");
  const roles = useTranslations("roles");
  const locale = useLocale();
  const { assessment, library, can } = useAssessment();
  const members = useCall("listMembers", { params: { id: assessment.id } });
  const [form, setForm] = useState({ email: "", name: "", role: "criterion_owner" as AssessmentRole, dimensions: [] as string[], language: locale as "en" | "fr" | "pt" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  if (!can("members.manage")) return null;
  if (members.loading && !members.data) return <Loading />;
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await members.reload();
      return true;
    } catch (e) {
      setError(e as Error);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const invite = async (event: FormEvent) => {
    event.preventDefault();
    const ok = await run(() =>
      call("inviteMember", {
        params: { id: assessment.id },
        body: { email: form.email, name: form.name || null, role: form.role, dimensionCodes: form.role === "criterion_owner" && form.dimensions.length ? form.dimensions : null, language: form.language },
      }),
    );
    if (ok) {
      setSent(form.email);
      setForm((f) => ({ ...f, email: "", name: "", dimensions: [] }));
    }
  };
  return (
    <div className="flex flex-col gap-4">
    <PageHeader title={t("pageTitle")} description={t("pageIntro")} />
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex flex-col gap-5">
        <ErrorBox error={error} />
        <Section title={t("members")}>
          <ul className="flex flex-col divide-y divide-line/70 text-sm">
            {members.data?.items.map((m) => (
              <li key={`${m.userId}-${m.role}`} className="flex flex-wrap items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{m.name}</p>
                  <p className="text-xs text-muted">
                    {m.email}{m.institution && ` · ${m.institution.name}`} · {roles(m.role)}
                    {m.dimensionCodes?.length ? ` · ${t("dimensions", { list: m.dimensionCodes.join(", ") })}` : ""}
                  </p>
                </div>
                <Button size="sm" variant="ghost" icon={Trash2} disabled={busy} onClick={() => void run(() => call("removeMember", { params: { id: assessment.id, userId: m.userId, role: m.role } }))}>
                  {t("remove")}
                </Button>
              </li>
            ))}
          </ul>
        </Section>
        {members.data && members.data.invitations.length > 0 && (
          <Section title={t("invitations")}>
            <ul className="flex flex-col divide-y divide-line/70 text-sm">
              {members.data.invitations.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{i.name ?? i.email} <StatusBadge status={i.status} /></p>
                    <p className="text-xs text-muted">{i.email} · {roles(i.role as AssessmentRole)} · {t("expires", { date: formatDate(i.expiresAt, locale) })}</p>
                  </div>
                  {i.status !== "used" && (
                    <>
                      <Button size="sm" variant="ghost" icon={RotateCw} disabled={busy} onClick={() => void run(() => call("resendInvitation", { params: { id: i.id } }))}>{t("resend")}</Button>
                      {i.status === "pending" && <Button size="sm" variant="ghost" icon={XCircle} disabled={busy} onClick={() => void run(() => call("revokeInvitation", { params: { id: i.id } }))}>{t("revoke")}</Button>}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
      <Section title={t("invite")} description={t("inviteIntro")}>
        <form onSubmit={invite} className="flex flex-col gap-3">
          {sent && <Notice tone="ok">{t("sent", { email: sent })}</Notice>}
          <Field label={t("email")} htmlFor="email">
            <Input id="email" type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          </Field>
          <Field label={t("name")} htmlFor="name">
            <Input id="name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </Field>
          <Field label={t("role")} htmlFor="role">
            <Select id="role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as AssessmentRole }))}>
              {ROLES.map((r) => <option key={r} value={r}>{roles(r)}</option>)}
            </Select>
          </Field>
          {form.role === "criterion_owner" && (
            <Field label={t("assign")} htmlFor="dims" hint={t("assignHint")}>
              <select
                id="dims"
                multiple
                size={8}
                className="w-full rounded-[var(--radius-control)] border border-line bg-white p-2 text-sm"
                value={form.dimensions}
                onChange={(e) => setForm((f) => ({ ...f, dimensions: [...e.target.selectedOptions].map((o) => o.value) }))}
              >
                {library.dimensions.map((d) => <option key={d.code} value={d.code}>{d.code} {d.name}</option>)}
              </select>
            </Field>
          )}
          <Field label={t("language")} htmlFor="lang">
            <Select id="lang" value={form.language} onChange={(e) => setForm((f) => ({ ...f, language: e.target.value as typeof form.language }))}>
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="pt">Português</option>
            </Select>
          </Field>
          <div>
            <Button type="submit" icon={MailPlus} disabled={busy || !form.email}>{t("send")}</Button>
          </div>
        </form>
      </Section>
      <AddExistingMember assessmentId={assessment.id} roles={ROLES} dimensions={library.dimensions} onAdded={members.reload} />
    </div>
    </div>
  );
}
