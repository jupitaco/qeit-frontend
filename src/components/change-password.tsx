"use client";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Check, Info, KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, PageHeader, Section } from "./ui";
import { ErrorBox, Notice } from "./common";
import { call } from "@/lib/api";
import { useSession } from "@/lib/session";

/** Change password. Required while a one-time password is in use (the first administrator). */
export function ChangePassword({ required = false }: { required?: boolean }) {
  const t = useTranslations("auth");
  const tApp = useTranslations("app");
  const { me, refresh } = useSession();
  const router = useRouter();
  const signOut = async () => {
    await call("logout").catch(() => undefined);
    window.dispatchEvent(new Event("qeit:signed-out"));
    router.replace("/sign-in?signedOut=1");
  };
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
  const valid = Boolean(current) && next.length >= 12 && next === confirm;
  const fields = (
    <>
      <ErrorBox error={error} />
      {done && <Notice tone="ok">{t("changed")}</Notice>}
      <Field label={required ? t("currentOneTime") : t("currentPassword")} htmlFor="current">
        <Input id="current" icon={KeyRound} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </Field>
      <Field label={t("newPassword")} htmlFor="new" hint={t("passwordRule")}>
        <Input id="new" icon={KeyRound} type="password" autoComplete="new-password" placeholder={t("newPasswordPlaceholder")} value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <Field label={t("repeatNew")} htmlFor="confirm" hint={confirm && confirm !== next ? t("mismatch") : undefined}>
        <Input id="confirm" icon={KeyRound} type="password" autoComplete="new-password" placeholder={t("confirmPlaceholder")} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
    </>
  );
  // The one-time password screen is an Access screen: a card with only this form and a way out.
  if (required)
    return (
      <>
        <h1 className="text-[22px] font-medium leading-7 text-ink">{t("changeTitle")}</h1>
        <p className="text-sm leading-5 text-muted">{me?.user.email}</p>
        <form onSubmit={submit} className="flex flex-col gap-4 pt-6">
          <p className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-[#d9def0] bg-primary-soft px-3 py-2.5 text-sm leading-6 text-primary">
            <Info size={16} className="mt-1 shrink-0" aria-hidden /> {t("changeRequired")}
          </p>
          {fields}
          <Button type="submit" size="lg" block icon={Check} disabled={busy || !valid}>
            {t("changeContinue")}
          </Button>
          <button type="button" onClick={() => void signOut()} className="pt-1 text-center text-sm leading-5 text-muted hover:text-ink">
            {tApp("signOut")}
          </button>
        </form>
      </>
    );
  return (
    <div className="flex max-w-xl flex-col">
      <PageHeader title={t("changeSubmit")} description={t("changeIntro")} />
      <Section>
        <form onSubmit={submit} className="flex flex-col gap-4">
          {fields}
          <div>
            <Button type="submit" icon={Check} disabled={busy || !valid}>
              {t("changeSubmit")}
            </Button>
          </div>
        </form>
      </Section>
    </div>
  );
}
