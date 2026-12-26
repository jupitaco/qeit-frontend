"use client";
import { AuthFrame } from "@/components/auth/auth-frame";
import { ErrorBox } from "@/components/common";
import { Button, Field, Input } from "@/components/ui";
import { call } from "@/lib/api";
import { rememberLanguage } from "@/lib/language";
import { useSession } from "@/lib/session";
import { KeyRound, User, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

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
      const me = await call("acceptInvitation", {
        body: { token, name, password },
      });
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
  if (token.length < 20)
    return (
      <div className="flex flex-col gap-4">
        <ErrorBox error={t("inviteInvalid")} />
        <Link
          href="/sign-in"
          className="text-center text-sm text-primary hover:underline"
        >
          {t("haveAccount")}
        </Link>
      </div>
    );
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <ErrorBox error={error} />
      <Field label={t("name")} htmlFor="name">
        <Input
          id="name"
          icon={User}
          autoComplete="name"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field
        label={t("newPassword")}
        htmlFor="password"
        hint={t("passwordRule")}
      >
        <Input
          id="password"
          icon={KeyRound}
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          placeholder={t("newPasswordPlaceholder")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Field
        label={t("confirmPassword")}
        htmlFor="confirm"
        hint={confirm && confirm !== password ? t("mismatch") : undefined}
      >
        <Input
          id="confirm"
          icon={KeyRound}
          type="password"
          autoComplete="new-password"
          required
          placeholder={t("confirmPlaceholder")}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </Field>
      <Button
        type="submit"
        size="lg"
        block
        icon={UserPlus}
        disabled={
          busy || name.trim().length < 2 || password.length < 12 || !confirm
        }
      >
        {t("setPassword")}
      </Button>
      <Link
        href="/sign-in"
        className="pt-1 text-center text-sm leading-5 text-primary hover:underline"
      >
        {t("haveAccount")}
      </Link>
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
