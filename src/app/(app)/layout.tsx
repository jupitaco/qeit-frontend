"use client";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { AuthFrame } from "@/components/auth-frame";
import { ChangePassword } from "@/components/change-password";
import { PageLoading } from "@/components/common";
import { useSession } from "@/lib/session";
import { ShellProvider } from "@/lib/shell";

export default function AppLayout({ children }: { children: ReactNode }) {
  const { me, loading } = useSession();
  if (loading || !me) return <PageLoading />;
  // A one-time password must be changed first: the Access screen, without navigation.
  if (me.user.mustChangePassword)
    return (
      <AuthFrame>
        <ChangePassword required />
      </AuthFrame>
    );
  return (
    <ShellProvider>
      <AppShell>{children}</AppShell>
    </ShellProvider>
  );
}
