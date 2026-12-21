"use client";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { KeyRound } from "lucide-react";
import { Button, Field, Input, PageHeader, Section } from "./ui";
import { ErrorBox, Notice } from "./common";
import { call } from "@/lib/api";
import { useSession } from "@/lib/session";

/** Change password. Required while a one-time password is in use (the first administrator). */
export function ChangePassword({ required = false }: { required?: boolean }) {
  const t = useTranslations("auth");
  const { refresh } = useSession();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [done, setDone] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await call("changePassword", { body: { currentPassword: current, newPassword: next } });
      setDone(true);
      setCurrent("");
      setNext("");
      setConfirm("");
      await refresh();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="max-w-xl">
      <PageHeader title={t("changeTitle")} description={required ? t("changeRequired") : undefined} />
      <Section>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <ErrorBox error={error} />
          {done && <Notice tone="ok">{t("changed")}</Notice>}
          <Field label={t("currentPassword")} htmlFor="current">
            <Input id="current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </Field>
          <Field label={t("newPassword")} htmlFor="new" hint={t("passwordRule")}>
            <Input id="new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
          <Field label={t("confirmPassword")} htmlFor="confirm" hint={confirm && confirm !== next ? t("mismatch") : undefined}>
            <Input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          <div>
            <Button type="submit" icon={KeyRound} disabled={busy || !current || next.length < 12 || next !== confirm}>
              {t("changeSubmit")}
            </Button>
          </div>
        </form>
      </Section>
    </div>
  );
}
