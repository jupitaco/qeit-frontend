"use client";
import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Building2, Lock, PenLine, Unlock, UserPlus, Users as UsersIcon } from "lucide-react";
import { Badge, Button, Checkbox, Field, Input, Modal, PageHeader, Section, Select, ButtonLink } from "@/components/ui";
import { ErrorBox, Loading, Notice, StatusBadge } from "@/components/common";
import { call } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import { useSession } from "@/lib/session";
import type { AdminUser, Institution } from "@/lib/types";

const INSTITUTION_TYPES: Institution["type"][] = ["operator", "regulator", "participant", "assessor", "other"];

/** IT administrators: people (invited by email) and institutions. */
/** Users (Figma "Users") or Institutions (Figma "Institutions"): one view, so both share their dialogs. */
export function PeopleView({ part }: { part: "users" | "institutions" }) {
  const t = useTranslations("people");
  const roles = useTranslations("roles");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { can } = useSession();
  const users = useCall("listUsers", { query: { limit: 200 } });
  const institutions = useCall("listInstitutions", {});
  const [form, setForm] = useState({ email: "", name: "", institutionId: "", canLead: false, itAdmin: false, libraryAdmin: false, preferredLanguage: locale as "en" | "fr" | "pt" });
  const [institution, setInstitution] = useState({ name: "", type: "participant" as Institution["type"], countryCode: "" });
  const [editingInst, setEditingInst] = useState<{ id: string; name: string; type: Institution["type"]; countryCode: string; active: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  if (!can("users.manage")) return <ErrorBox error={tApp("noAccess")} />;
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e as Error);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const create = async (event: FormEvent) => {
    event.preventDefault();
    const systemRoles = [...(form.itAdmin ? (["it_admin"] as const) : []), ...(form.libraryAdmin ? (["library_admin"] as const) : [])];
    const ok = await run(async () => {
      const r = await call("createUser", {
        body: { email: form.email, name: form.name, institutionId: form.institutionId || null, systemRoles, canLead: form.canLead, preferredLanguage: form.preferredLanguage },
      });
      setMessage(t("invited", { email: r.user.email }));
      await users.reload();
    });
    if (ok) {
      setForm((f) => ({ ...f, email: "", name: "", canLead: false, itAdmin: false, libraryAdmin: false }));
      setCreating(false);
    }
  };
  const patch = (u: AdminUser, body: { status?: "active" | "disabled"; canLead?: boolean }) =>
    run(async () => {
      await call("updateUser", { params: { id: u.id }, body });
      await users.reload();
    });
  return (
    <>
      <div className="flex flex-col gap-4">
        <PageHeader
          title={part === "users" ? t("usersTitle") : t("institutions")}
          description={part === "users" ? t("usersIntro", { count: users.data?.items.length ?? 0 }) : t("institutionsIntro")}
          actions={
            part === "users" ? (
              <>
                <ButtonLink href="/institutions" variant="secondary" icon={Building2}>
                  {t("institutions")}
                </ButtonLink>
                <Button icon={UserPlus} onClick={() => setCreating(true)}>
                  {t("createUser")}
                </Button>
              </>
            ) : (
              <ButtonLink href="/people" variant="secondary" icon={UsersIcon}>
                {t("usersTitle")}
              </ButtonLink>
            )
          }
        />
        <div className="flex flex-col gap-4">
          <div className="flex min-w-0 flex-col gap-4">
            <ErrorBox error={error} />
            {message && <Notice tone="ok">{message}</Notice>}
            {part === "users" && (
              <Section title={t("people")} bodyClassName="p-0">
                {users.loading && !users.data ? (
                  <Loading />
                ) : (
                  <div className="overflow-x-auto" tabIndex={0}>
                    <table className="qt stack-mobile min-w-[720px]">
                      <thead>
                        <tr className="border-b border-line text-left text-xs text-muted">
                          <th className="px-2 py-2 font-normal">{t("name")}</th>
                          <th className="px-2 py-2 font-normal">{t("roles")}</th>
                          <th className="px-2 py-2 font-normal">{t("lastSignIn")}</th>
                          <th className="px-2 py-2 font-normal">{t("status")}</th>
                          <th className="px-2 py-2 font-normal" />
                        </tr>
                      </thead>
                      <tbody>
                        {users.data?.items.map((u) => (
                          <tr key={u.id} className="border-b border-line/70 last:border-0">
                            <td className="px-2 py-2" data-label={t("name")}>
                              <p className="font-medium">{u.name}</p>
                              <p className="text-xs text-muted">
                                {u.email}
                                {u.institution && ` · ${u.institution.name}`}
                              </p>
                            </td>
                            <td className="px-2 py-2 text-xs" data-label={t("roles")}>
                              {[...u.systemRoles.map((r) => roles(r)), ...(u.canLead ? [t("canLead")] : [])].join(", ") || "—"}
                            </td>
                            <td className="px-2 py-2 text-xs text-muted" data-label={t("lastSignIn")}>
                              {formatDateTime(u.lastLoginAt, locale)}
                            </td>
                            <td className="px-2 py-2" data-label={t("status")}>
                              <StatusBadge status={u.status} />
                              {u.locked && (
                                <Badge tone="danger" icon={Lock} className="ml-1">
                                  {t("locked")}
                                </Badge>
                              )}
                            </td>
                            <td className="px-2 py-2 text-right">
                              <div className="flex justify-end gap-1">
                                {u.locked && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    icon={Unlock}
                                    disabled={busy}
                                    onClick={() =>
                                      void run(async () => {
                                        await call("unlockUser", { params: { id: u.id } });
                                        await users.reload();
                                      })
                                    }
                                  >
                                    {t("unlock")}
                                  </Button>
                                )}
                                {u.status === "active" && (
                                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => void patch(u, { status: "disabled" })}>
                                    {t("disable")}
                                  </Button>
                                )}
                                {u.status === "disabled" && (
                                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => void patch(u, { status: "active" })}>
                                    {t("enable")}
                                  </Button>
                                )}
                                <Button size="sm" variant="ghost" disabled={busy} onClick={() => void patch(u, { canLead: !u.canLead })}>
                                  {u.canLead ? t("removeLead") : t("allowLead")}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Section>
            )}
            {part === "institutions" && (
              <Section title={t("institutions")}>
                <ul className="flex flex-col divide-y divide-line/70 text-sm">
                  {institutions.data?.items.map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-3 py-2">
                      <span>
                        <span className="font-medium">{i.name}</span>{" "}
                        <span className="text-xs text-muted">
                          · {t(`types.${i.type}`)}
                          {i.countryCode && ` · ${i.countryCode}`}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {!i.active && <Badge tone="neutral">{t("inactive")}</Badge>}
                        <Button size="sm" variant="ghost" icon={PenLine} onClick={() => setEditingInst({ id: i.id, name: i.name, type: i.type, countryCode: i.countryCode ?? "", active: i.active })}>
                          {t("editInstitution")}
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
                <form
                  className="mt-4 grid gap-2 sm:grid-cols-[1fr_160px_90px_auto] sm:items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(async () => {
                      await call("createInstitution", { body: { name: institution.name, type: institution.type, countryCode: institution.countryCode || null } });
                      setInstitution({ name: "", type: "participant", countryCode: "" });
                      await institutions.reload();
                    });
                  }}
                >
                  <Field label={t("institutionName")} htmlFor="inst-name">
                    <Input id="inst-name" compact value={institution.name} onChange={(e) => setInstitution((v) => ({ ...v, name: e.target.value }))} />
                  </Field>
                  <Field label={t("institutionType")} htmlFor="inst-type">
                    <Select id="inst-type" compact value={institution.type} onChange={(e) => setInstitution((v) => ({ ...v, type: e.target.value as Institution["type"] }))}>
                      {INSTITUTION_TYPES.map((k) => (
                        <option key={k} value={k}>
                          {t(`types.${k}`)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t("country")} htmlFor="inst-country">
                    <Input id="inst-country" compact maxLength={2} value={institution.countryCode} onChange={(e) => setInstitution((v) => ({ ...v, countryCode: e.target.value.toUpperCase() }))} />
                  </Field>
                  <Button type="submit" size="sm" icon={Building2} disabled={busy || institution.name.trim().length < 2}>
                    {t("addInstitution")}
                  </Button>
                </form>
              </Section>
            )}
          </div>
          {part === "users" && (
            <Modal open={creating} onClose={() => setCreating(false)} title={t("invite")} description={t("inviteIntro")}>
              <form onSubmit={create} className="flex flex-col gap-3">
                <Field label={t("email")} htmlFor="email">
                  <Input id="email" type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
                </Field>
                <Field label={t("name")} htmlFor="name">
                  <Input id="name" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                </Field>
                <Field label={t("institution")} htmlFor="institution">
                  <Select id="institution" value={form.institutionId} onChange={(e) => setForm((f) => ({ ...f, institutionId: e.target.value }))}>
                    <option value="">{t("noInstitution")}</option>
                    {institutions.data?.items
                      .filter((i) => i.active)
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                  </Select>
                </Field>
                <Field label={tApp("language")} htmlFor="language">
                  <Select id="language" value={form.preferredLanguage} onChange={(e) => setForm((f) => ({ ...f, preferredLanguage: e.target.value as typeof form.preferredLanguage }))}>
                    <option value="en">English</option>
                    <option value="fr">Français</option>
                    <option value="pt">Português</option>
                  </Select>
                </Field>
                <Checkbox checked={form.canLead} onChange={(v) => setForm((f) => ({ ...f, canLead: v }))}>
                  {t("canLeadCheck")}
                </Checkbox>
                <Checkbox checked={form.itAdmin} onChange={(v) => setForm((f) => ({ ...f, itAdmin: v }))}>
                  {roles("it_admin")}
                </Checkbox>
                <Checkbox checked={form.libraryAdmin} onChange={(v) => setForm((f) => ({ ...f, libraryAdmin: v }))}>
                  {roles("library_admin")}
                </Checkbox>
                <div>
                  <Button type="submit" icon={UserPlus} disabled={busy || !form.email || form.name.trim().length < 2}>
                    {t("send")}
                  </Button>
                </div>
              </form>
            </Modal>
          )}
        </div>
      </div>
      <Modal
        open={editingInst !== null}
        onClose={() => setEditingInst(null)}
        title={t("editInstitution")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingInst(null)}>
              {tApp("cancel")}
            </Button>
            <Button
              disabled={busy || !editingInst || editingInst.name.trim().length < 2 || (editingInst.countryCode !== "" && editingInst.countryCode.length !== 2)}
              onClick={() => {
                if (!editingInst) return;
                void run(async () => {
                  await call("updateInstitution", {
                    params: { id: editingInst.id },
                    body: { name: editingInst.name, type: editingInst.type, countryCode: editingInst.countryCode || null, active: editingInst.active },
                  });
                  await institutions.reload();
                  setEditingInst(null);
                });
              }}
            >
              {tApp("save")}
            </Button>
          </>
        }
      >
        {editingInst && (
          <div className="flex flex-col gap-4">
            <Field label={t("institutionName")} htmlFor="edit-inst-name">
              <Input id="edit-inst-name" value={editingInst.name} onChange={(e) => setEditingInst((v) => (v ? { ...v, name: e.target.value } : v))} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("institutionType")} htmlFor="edit-inst-type">
                <Select id="edit-inst-type" value={editingInst.type} onChange={(e) => setEditingInst((v) => (v ? { ...v, type: e.target.value as Institution["type"] } : v))}>
                  {INSTITUTION_TYPES.map((k) => (
                    <option key={k} value={k}>
                      {t(`types.${k}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("country")} htmlFor="edit-inst-country">
                <Input id="edit-inst-country" maxLength={2} value={editingInst.countryCode} onChange={(e) => setEditingInst((v) => (v ? { ...v, countryCode: e.target.value.toUpperCase() } : v))} />
              </Field>
            </div>
            <Checkbox checked={editingInst.active} onChange={(active) => setEditingInst((v) => (v ? { ...v, active } : v))}>
              {t("institutionActive")}
            </Checkbox>
          </div>
        )}
      </Modal>
    </>
  );
}
