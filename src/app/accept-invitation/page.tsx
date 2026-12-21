"use client";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { KeyRound } from "lucide-react";
import { AuthFrame } from "@/components/auth-frame";
import { Button, Field, Input } from "@/components/ui";
import { ErrorBox } from "@/components/common";
import { call } from "@/lib/api";
import { useSession } from "@/lib/session";
import { rememberLanguage } from "@/lib/language";

/** The link in an invitation email: /accept-invitation?token=…. The person sets their name and password. */
function AcceptForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const { signIn } = useSession();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirm) return setError(t("mismatch"));
    setBusy(true);
    setError(null);
    try {
      const me = await call("acceptInvitation", { body: { token, name, password } });
      rememberLanguage(me.user.preferredLanguage);
      signIn(me);
      router.replace("/");
      router.refresh();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  if (token.length < 20) return <ErrorBox error={t("inviteInvalid")} />;
  return (
    <form onSubmit={submit} className="flex max-w-md flex-col gap-4">
      <ErrorBox error={error} />
      <Field label={t("name")} htmlFor="name">
        <Input id="name" autoComplete="name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label={t("newPassword")} htmlFor="password" hint={t("passwordRule")}>
        <Input id="password" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Field label={t("confirmPassword")} htmlFor="confirm">
        <Input id="confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      <Button type="submit" size="lg" icon={KeyRound} disabled={busy || name.trim().length < 2 || password.length < 12 || !confirm}>
        {t("setPassword")}
      </Button>
    </form>
  );
}

export default function AcceptInvitationPage() {
  const t = useTranslations("auth");
  return (
    <AuthFrame title={t("inviteTitle")} intro={t("inviteIntro")}>
      <Suspense>
        <AcceptForm />
      </Suspense>
    </AuthFrame>
  );
}
