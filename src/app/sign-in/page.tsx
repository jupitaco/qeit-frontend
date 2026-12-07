"use client";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { LogIn } from "lucide-react";
import { AuthFrame } from "@/components/auth-frame";
import { Button, Field, Input } from "@/components/ui";
import { ErrorBox } from "@/components/common";
import { api, type User } from "@/lib/api";
import { useSession } from "@/lib/session";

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
      const me = await api<{ user: User; permissions: string[] }>("/auth/sign-in", { body: { email, password } });
      document.cookie = `qeit_lang=${me.user.language}; path=/; max-age=31536000; samesite=lax`;
      signIn(me.user, me.permissions);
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
    <form onSubmit={submit} className="flex max-w-md flex-col gap-4" noValidate>
      <ErrorBox error={error} />
      <Field label={t("email")} htmlFor="email">
        <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={t("password")} htmlFor="password">
        <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Button type="submit" size="lg" icon={LogIn} disabled={busy || !email || !password}>
        {busy ? t("signingIn") : t("signIn")}
      </Button>
      <p className="text-sm leading-6 text-muted">{t("noAccount")}</p>
    </form>
  );
}

export default function SignInPage() {
  const t = useTranslations("auth");
  return (
    <AuthFrame title={t("signInTitle")} intro={t("signInIntro")}>
      <Suspense>
        <SignInForm />
      </Suspense>
    </AuthFrame>
  );
}
