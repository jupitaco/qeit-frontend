"use client";
import { use, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { KeyRound } from "lucide-react";
import { AuthFrame } from "@/components/auth-frame";
import { Button, Field, Input } from "@/components/ui";
import { ErrorBox, Loading } from "@/components/common";
import { api, type User } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

export default function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const t = useTranslations("auth");
  const roles = useTranslations("roles");
  const router = useRouter();
  const { signIn } = useSession();
  const invitation = useApi<{ name: string; email: string; role: string }>(`/invitations/${encodeURIComponent(token)}`);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirm) return setError(t("mismatch"));
    setBusy(true);
    setError(null);
    try {
      const me = await api<{ user: User; permissions: string[] }>(`/invitations/${encodeURIComponent(token)}/accept`, { body: { password } });
      document.cookie = `qeit_lang=${me.user.language}; path=/; max-age=31536000; samesite=lax`;
      signIn(me.user, me.permissions);
      router.replace("/");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (invitation.loading) return <AuthFrame title={t("inviteTitle")}><Loading /></AuthFrame>;
  if (invitation.error || !invitation.data) return <AuthFrame title={t("inviteTitle")}><ErrorBox error={t("inviteInvalid")} /></AuthFrame>;
  return (
    <AuthFrame title={t("inviteTitle")} intro={t("inviteIntro", { name: invitation.data.name, role: roles(invitation.data.role) })}>
      <form onSubmit={submit} className="flex max-w-md flex-col gap-4">
        <ErrorBox error={error} />
        <Field label={t("email")} htmlFor="email">
          <Input id="email" value={invitation.data.email} readOnly autoComplete="username" />
        </Field>
        <Field label={t("newPassword")} htmlFor="password" hint={t("passwordRule")}>
          <Input id="password" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label={t("confirmPassword")} htmlFor="confirm">
          <Input id="confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <Button type="submit" size="lg" icon={KeyRound} disabled={busy || password.length < 12 || !confirm}>
          {t("setPassword")}
        </Button>
      </form>
    </AuthFrame>
  );
}
