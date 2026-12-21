"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Plus, ShieldOff } from "lucide-react";
import { Badge, Button, Field, Input, Modal, Section, Select, Textarea } from "./ui";
import { ErrorBox, Loading } from "./common";
import { call } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useCall } from "@/lib/use-api";

/**
 * Consents to share another institution's evidence in this assessment. A person of the owning institution records or
 * revokes consent; so may the assessment lead, from a signed consent letter. The server decides; this only asks.
 */
export function Consents({ assessmentId, isLead }: { assessmentId: string; isLead: boolean }) {
  const t = useTranslations("consents");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { me } = useSession();
  const list = useCall("listConsents", { query: { assessmentId } });
  const institutions = useCall("listInstitutions", {});
  const mine = me?.user.institution?.id ?? null;
  const owners = (institutions.data?.items ?? []).filter((i) => i.active && (isLead || i.id === mine));
  const [adding, setAdding] = useState(false);
  const [owner, setOwner] = useState("");
  const [scope, setScope] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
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
  const open = () => {
    setOwner(owners[0]?.id ?? "");
    setScope("");
    setReference("");
    setAdding(true);
  };
  const items = list.data?.items ?? [];
  return (
    <Section title={t("title")} description={t("intro")} action={owners.length > 0 ? <Button size="sm" variant="secondary" icon={Plus} onClick={open}>{t("record")}</Button> : undefined}>
      <ErrorBox error={error ?? list.error} />
      {list.loading && !list.data ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted">{t("none")}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line/70">
          {items.map((c) => (
            <li key={c.id} className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {c.ownerInstitution.name} <Badge tone={c.active ? "success" : "neutral"}>{c.active ? t("active") : t("revoked")}</Badge>
                </p>
                <p className="mt-1 leading-6">{c.scope}</p>
                <p className="mt-1 text-xs text-muted">
                  {c.reference && `${t("reference")}: ${c.reference} · `}
                  {t("granted", { name: c.grantedBy.name, date: formatDateTime(c.grantedAt, locale) })}
                  {c.revokedAt && ` · ${t("revokedAt", { date: formatDateTime(c.revokedAt, locale) })}`}
                </p>
              </div>
              {c.active && (isLead || c.ownerInstitution.id === mine) && (
                <Button size="sm" variant="ghost" icon={ShieldOff} disabled={busy} onClick={() => void run(() => call("revokeConsent", { params: { id: c.id } }))}>{t("revoke")}</Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title={t("record")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdding(false)}>{tApp("cancel")}</Button>
            <Button
              disabled={busy || !owner || scope.trim().length < 3}
              onClick={() =>
                void run(() => call("createConsent", { body: { ownerInstitutionId: owner, beneficiaryAssessmentId: assessmentId, scope, reference: reference.trim() || null } })).then((ok) => ok && setAdding(false))
              }
            >
              {t("record")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label={t("owner")} htmlFor="consent-owner" hint={isLead ? t("ownerHintLead") : t("ownerHint")}>
            <Select id="consent-owner" value={owner} onChange={(e) => setOwner(e.target.value)}>
              {owners.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </Select>
          </Field>
          <Field label={t("scope")} htmlFor="consent-scope" hint={t("scopeHint")}>
            <Textarea id="consent-scope" value={scope} onChange={(e) => setScope(e.target.value)} />
          </Field>
          <Field label={t("reference")} htmlFor="consent-ref" hint={t("referenceHint")}>
            <Input id="consent-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </Section>
  );
}
