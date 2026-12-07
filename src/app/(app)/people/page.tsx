"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Building2, Copy, Send, UserPlus } from "lucide-react";
import { Badge, Button, Field, Input, PageHeader, Section, Select } from "@/components/ui";
import { ErrorBox, Loading, Notice } from "@/components/common";
import { api, type Role, type User } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

type Person = User & { status: string; lastSignInAt: string | null };
type Institution = { id: string; name: string; kind: string };
const ALL_ROLES: Role[] = ["lead", "owner", "reviewer", "authority", "supervisor", "executive", "participant", "admin"];
const KINDS = ["operator", "central-bank", "participant", "regulator", "other"] as const;

/** Invite people by email and manage their accounts (NFR-QEIT-05, FR-QEIT-30). */
export default function PeoplePage() {
  const t = useTranslations("people");
  const roles = useTranslations("roles");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { user: me, can } = useSession();
  const people = useApi<{ users: Person[] }>("/users");
  const institutions = useApi<{ institutions: Institution[] }>("/institutions");
  const [form, setForm] = useState({ email: "", name: "", role: "owner" as Role, institutionId: "", language: locale });
  const [link, setLink] = useState<{ name: string; url: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [institution, setInstitution] = useState({ name: "", kind: "participant" as (typeof KINDS)[number] });
  if (!can("users.invite-team")) return <ErrorBox error={tApp("noAccess")} />;
  const invitable = can("users.manage") ? ALL_ROLES : ALL_ROLES.filter((r) => r !== "admin");
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await work();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const invite = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const r = await api<{ user: User; inviteLink: string | null }>("/users/invite", { body: { ...form, institutionId: form.institutionId || null } });
      setLink(r.inviteLink ? { name: r.user.name, url: r.inviteLink } : null);
      if (!r.inviteLink) setMessage(t("invited", { email: r.user.email }));
      setForm((f) => ({ ...f, email: "", name: "" }));
      await people.reload();
    });
  };
  const reinvite = (person: Person) =>
    run(async () => {
      const r = await api<{ inviteLink: string | null }>(`/users/${person.id}/reinvite`, { body: {} });
      setLink(r.inviteLink ? { name: person.name, url: r.inviteLink } : null);
      if (!r.inviteLink) setMessage(t("invited", { email: person.email }));
    });
  const patch = (person: Person, body: Partial<Pick<Person, "role" | "status">>) =>
    run(async () => {
      await api(`/users/${person.id}`, { method: "PATCH", body });
      await people.reload();
    });
  const addInstitution = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await api("/institutions", { body: institution });
      setInstitution({ name: "", kind: "participant" });
      await institutions.reload();
    });
  };
  const institutionName = (id: string | null) => institutions.data?.institutions.find((i) => i.id === id)?.name ?? "";
  return (
    <>
      <PageHeader title={t("title")} description={t("intro", { days: 7 })} />
      <div className="flex flex-col gap-5">
        <ErrorBox error={error} />
        {message && <Notice tone="ok">{message}</Notice>}
        {link && (
          <Notice
            tone="warn"
            action={
              <Button
                size="sm"
                variant="secondary"
                icon={Copy}
                onClick={() => {
                  void navigator.clipboard?.writeText(link.url);
                  setCopied(true);
                }}
              >
                {copied ? tApp("copied") : tApp("copy")}
              </Button>
            }
          >
            <p>{t("inviteLink", { name: link.name })}</p>
            {link.url.startsWith("/") ? (
              <Link href={link.url} className="mt-1 block break-all font-mono text-xs underline">
                {link.url}
              </Link>
            ) : (
              <p className="mt-1 break-all font-mono text-xs">{link.url}</p>
            )}
          </Notice>
        )}
        <Section title={t("invite")}>
          <form onSubmit={invite} className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_200px_200px_140px_auto] xl:items-end">
            <Field label={t("name")} htmlFor="invite-name">
              <Input id="invite-name" compact required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label={t("email")} htmlFor="invite-email">
              <Input id="invite-email" compact type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label={t("role")} htmlFor="invite-role">
              <Select id="invite-role" compact value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                {invitable.map((r) => <option key={r} value={r}>{roles(r)}</option>)}
              </Select>
            </Field>
            <Field label={t("institution")} htmlFor="invite-institution">
              <Select id="invite-institution" compact value={form.institutionId} onChange={(e) => setForm({ ...form, institutionId: e.target.value })}>
                <option value="">—</option>
                {institutions.data?.institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </Select>
            </Field>
            <Field label={t("language")} htmlFor="invite-language">
              <Select id="invite-language" compact value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="pt">Português</option>
              </Select>
            </Field>
            <Button type="submit" icon={UserPlus} disabled={busy}>{t("invite")}</Button>
          </form>
        </Section>
        <Section title={t("title")}>
          {people.loading && !people.data ? (
            <Loading />
          ) : (
            <div className="overflow-x-auto">
              <table className="stack-mobile w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-muted">
                    <th className="py-2 pr-3 font-normal">{t("name")}</th>
                    <th className="py-2 pr-3 font-normal">{t("role")}</th>
                    <th className="py-2 pr-3 font-normal">{t("status")}</th>
                    <th className="py-2 pr-3 font-normal">{t("lastSignIn")}</th>
                    <th className="py-2 font-normal"><span className="sr-only">{t("status")}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {people.data?.users.map((p) => (
                    <tr key={p.id} className={`border-b border-line/70 last:border-0 ${p.status === "disabled" ? "opacity-60" : ""}`}>
                      <td className="py-2 pr-3" data-label={t("name")}>
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-muted">{p.email}{institutionName(p.institutionId) && ` · ${institutionName(p.institutionId)}`}</p>
                      </td>
                      <td className="py-2 pr-3" data-label={t("role")}>
                        {can("users.manage") && p.id !== me?.id ? (
                          <Select compact className="w-52" aria-label={`${t("role")} ${p.name}`} value={p.role} onChange={(e) => void patch(p, { role: e.target.value as Role })}>
                            {ALL_ROLES.map((r) => <option key={r} value={r}>{roles(r)}</option>)}
                          </Select>
                        ) : (
                          roles(p.role)
                        )}
                      </td>
                      <td className="py-2 pr-3" data-label={t("status")}>
                        <Badge tone={p.status === "active" ? "success" : p.status === "invited" ? "amber" : "neutral"}>{t(`statuses.${p.status}` as never)}</Badge>
                      </td>
                      <td className="py-2 pr-3 text-muted" data-label={t("lastSignIn")}>{p.lastSignInAt ? formatDateTime(p.lastSignInAt, locale) : t("never")}</td>
                      <td className="py-2 text-right" data-label="">
                        <div className="flex justify-end gap-2">
                          {p.status === "invited" && <Button size="sm" variant="secondary" icon={Send} disabled={busy} onClick={() => void reinvite(p)}>{t("reinvite")}</Button>}
                          {can("users.manage") && p.id !== me?.id && p.status !== "invited" && (
                            <Button size="sm" variant={p.status === "active" ? "danger" : "secondary"} disabled={busy} onClick={() => void patch(p, { status: p.status === "active" ? "disabled" : "active" })}>
                              {p.status === "active" ? t("disable") : t("enable")}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        <Section title={t("institutions")}>
          <div className="flex flex-col gap-3">
            <ul className="flex flex-wrap gap-2">
              {institutions.data?.institutions.map((i) => (
                <li key={i.id}>
                  <Badge icon={Building2}>{i.name} · {t(`institutionKind.${i.kind}` as never)}</Badge>
                </li>
              ))}
            </ul>
            <form onSubmit={addInstitution} className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <Field label={t("institution")} htmlFor="inst-name" className="flex-1">
                <Input id="inst-name" compact required minLength={2} value={institution.name} onChange={(e) => setInstitution({ ...institution, name: e.target.value })} />
              </Field>
              <Select compact className="w-48" aria-label={t("institution")} value={institution.kind} onChange={(e) => setInstitution({ ...institution, kind: e.target.value as (typeof KINDS)[number] })}>
                {KINDS.map((k) => <option key={k} value={k}>{t(`institutionKind.${k}`)}</option>)}
              </Select>
              <Button type="submit" variant="secondary" disabled={busy}>{t("addInstitution")}</Button>
            </form>
          </div>
        </Section>
      </div>
    </>
  );
}
