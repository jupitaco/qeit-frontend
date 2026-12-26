"use client";
import { ErrorBox, Loading, Notice } from "@/components/common";
import {
  Badge,
  Button,
  ButtonLink,
  Checkbox,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Section,
} from "@/components/ui";
import { call } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { ApiClient } from "@/lib/types";
import { useCall } from "@/lib/use-api";
import { BookOpen, Bot, Copy, KeyRound, Plus, ShieldOff } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

const SCOPES = ["read:assessments", "read:results", "read:actions"] as const;
type Scope = (typeof SCOPES)[number];

/** Read-API clients (bearer tokens) for other systems. The token is shown once, when the client is created. */
export default function ApiClientsPage() {
  const t = useTranslations("apiClients");
  const tShell = useTranslations("shell");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { can } = useSession();
  const list = useCall("listApiClients", can("api_clients.manage") ? {} : null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    scopes: ["read:assessments"] as Scope[],
    assessmentIds: "",
    rate: "",
  });
  const [token, setToken] = useState<{ name: string; token: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);
  const [revoking, setRevoking] = useState<ApiClient | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  if (!can("api_clients.manage")) return <ErrorBox error={tApp("noAccess")} />;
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
  const create = () =>
    run(async () => {
      const ids = form.assessmentIds
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const r = await call("createApiClient", {
        body: {
          name: form.name,
          scopes: form.scopes,
          assessmentIds: ids.length ? ids : null,
          ...(form.rate ? { rateLimitPerMin: Number(form.rate) } : {}),
        },
      });
      setCreating(false);
      setCopied(false);
      setToken({ name: r.client.name, token: r.token });
      setForm({
        name: "",
        scopes: ["read:assessments"],
        assessmentIds: "",
        rate: "",
      });
    });
  const items = list.data?.items ?? [];
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("intro")}
        actions={
          <>
            <ButtonLink href="/library" variant="secondary" icon={BookOpen}>
              {tShell("crumbs.library")}
            </ButtonLink>
            <ButtonLink href="/ai" variant="secondary" icon={Bot}>
              {tShell("crumbs.ai")}
            </ButtonLink>
            <Button icon={Plus} onClick={() => setCreating(true)}>
              {t("create")}
            </Button>
          </>
        }
      />
      <div className="flex flex-col gap-5">
        <ErrorBox error={error ?? list.error} />
        {list.loading && !list.data ? (
          <Loading />
        ) : items.length === 0 ? (
          <EmptyState
            icon={KeyRound}
            title={t("empty")}
            body={t("emptyBody")}
          />
        ) : (
          <Section title={t("clients")}>
            <ul className="flex flex-col divide-y divide-line/70">
              {items.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-start"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {c.name}{" "}
                      <Badge tone={c.revokedAt ? "neutral" : "success"}>
                        {c.revokedAt ? t("revoked") : t("active")}
                      </Badge>
                    </p>
                    <p className="text-xs text-muted">
                      {c.scopes
                        .map((s) => t(`scopes.${s.replace(":", "_")}`))
                        .join(" · ")}{" "}
                      · {t("rate", { count: c.rateLimitPerMin })}
                    </p>
                    <p className="text-xs text-muted">
                      {c.assessmentIds
                        ? t("limited", { count: c.assessmentIds.length })
                        : t("allAssessments")}{" "}
                      ·{" "}
                      {t("created", {
                        date: formatDateTime(c.createdAt, locale),
                      })}
                      {` · ${c.lastUsedAt ? t("lastUsed", { date: formatDateTime(c.lastUsedAt, locale) }) : t("neverUsed")}`}
                      {c.revokedAt &&
                        ` · ${t("revokedAt", { date: formatDateTime(c.revokedAt, locale) })}`}
                    </p>
                  </div>
                  {!c.revokedAt && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={ShieldOff}
                      onClick={() => setRevoking(c)}
                    >
                      {t("revoke")}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title={t("create")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>
              {tApp("cancel")}
            </Button>
            <Button
              disabled={
                busy || form.name.trim().length < 2 || form.scopes.length === 0
              }
              onClick={() => void create()}
            >
              {t("create")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label={t("name")} htmlFor="client-name" hint={t("nameHint")}>
            <Input
              id="client-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">
              {t("scopesTitle")}
            </legend>
            {SCOPES.map((s) => (
              <Checkbox
                key={s}
                checked={form.scopes.includes(s)}
                onChange={(on) =>
                  setForm((f) => ({
                    ...f,
                    scopes: on
                      ? [...f.scopes, s]
                      : f.scopes.filter((x) => x !== s),
                  }))
                }
              >
                {t(`scopes.${s.replace(":", "_")}`)}
              </Checkbox>
            ))}
          </fieldset>
          <Field
            label={t("assessments")}
            htmlFor="client-assessments"
            hint={t("assessmentsHint")}
          >
            <Input
              id="client-assessments"
              value={form.assessmentIds}
              onChange={(e) =>
                setForm((f) => ({ ...f, assessmentIds: e.target.value }))
              }
            />
          </Field>
          <Field
            label={t("rateField")}
            htmlFor="client-rate"
            hint={t("rateHint")}
          >
            <Input
              id="client-rate"
              inputMode="numeric"
              value={form.rate}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  rate: e.target.value.replace(/\D/g, ""),
                }))
              }
            />
          </Field>
        </div>
      </Modal>
      <Modal
        open={token !== null}
        onClose={() => setToken(null)}
        title={t("tokenTitle", { name: token?.name ?? "" })}
        footer={<Button onClick={() => setToken(null)}>{t("stored")}</Button>}
      >
        <div className="flex flex-col gap-3">
          <Notice tone="warn">{t("tokenOnce")}</Notice>
          <code className="block break-all rounded-lg bg-subtle p-3 font-mono text-xs">
            {token?.token}
          </code>
          <div>
            <Button
              size="sm"
              variant="secondary"
              icon={Copy}
              onClick={() =>
                token &&
                void navigator.clipboard
                  .writeText(token.token)
                  .then(() => setCopied(true))
              }
            >
              {copied ? tApp("copied") : tApp("copy")}
            </Button>
          </div>
        </div>
      </Modal>
      <Modal
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        title={t("revokeTitle", { name: revoking?.name ?? "" })}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRevoking(null)}>
              {tApp("cancel")}
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() =>
                revoking &&
                void run(() =>
                  call("revokeApiClient", { params: { id: revoking.id } }),
                ).then((ok) => ok && setRevoking(null))
              }
            >
              {t("revoke")}
            </Button>
          </>
        }
      >
        <p className="text-sm">{t("revokeBody")}</p>
      </Modal>
    </>
  );
}
