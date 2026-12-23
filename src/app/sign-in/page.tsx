"use client";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { CheckCircle2, KeyRound, LogIn, Mail } from "lucide-react";
import { AuthFrame } from "@/components/auth-frame";
import { Button, Field, Input } from "@/components/ui";
import { ErrorBox } from "@/components/common";
import { call } from "@/lib/api";
import { useSession } from "@/lib/session";
import { rememberLanguage } from "@/lib/language";

function SignInForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const me = await call("login", { body: { email, password } });
      rememberLanguage(me.user.preferredLanguage);
      signIn(me);
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setPassword("");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <ErrorBox error={error} />
      <Field label={t("email")} htmlFor="email">
        <Input id="email" icon={Mail} type="email" autoComplete="username" required placeholder={t("emailPlaceholder")} value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={t("password")} htmlFor="password">
        <Input id="password" icon={KeyRound} type="password" autoComplete="current-password" required placeholder={t("passwordPlaceholder")} value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Button type="submit" size="lg" icon={LogIn} block disabled={busy || !email || !password}>
        {busy ? t("signingIn") : t("signIn")}
      </Button>
      <p className="pt-1 text-center text-sm leading-5 text-primary">{t("lockedHelp")}</p>
    </form>
  );
}

function SignInScreen() {
  const t = useTranslations("auth");
  const params = useSearchParams();
  const [again, setAgain] = useState(false);
  // After Sign out: "You are signed out", and only a way back in.
  if (params.get("signedOut") && !again)
    return (
      <AuthFrame title={t("signedOutTitle")} intro={t("signInIntro")}>
        <div className="flex flex-col gap-4">
          <p role="status" className="flex items-center gap-2.5 rounded-[var(--radius-control)] border border-[#cfe3d4] bg-[#eef7f0] px-3 py-2.5 text-sm leading-5 text-[#2f6b3a]">
            <CheckCircle2 size={16} className="shrink-0" aria-hidden /> {t("signedOutBody")}
          </p>
          <Button size="lg" block icon={LogIn} onClick={() => setAgain(true)}>
            {t("signInAgain")}
          </Button>
        </div>
      </AuthFrame>
    );
  return (
    <AuthFrame title={t("signInTitle")} intro={t("signInIntro")}>
      <SignInForm />
    </AuthFrame>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInScreen />
    </Suspense>
  );
}
