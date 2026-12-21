"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { BookOpen, ClipboardList, Globe2, KeyRound, LayoutDashboard, LogOut, ScrollText, Settings, Users } from "lucide-react";
import { LanguageSwitch } from "@/components/language-switch";
import { Loading } from "@/components/common";
import { call } from "@/lib/api";
import { LOGO_SRC } from "@/lib/assets";
import { useSession } from "@/lib/session";
import { ChangePassword } from "@/components/change-password";

export default function AppLayout({ children }: { children: ReactNode }) {
  const { me, can, hasRole, loading } = useSession();
  const t = useTranslations("nav");
  const tApp = useTranslations("app");
  const roles = useTranslations("roles");
  const pathname = usePathname();
  const router = useRouter();
  if (loading || !me)
    return (
      <div className="mx-auto max-w-6xl px-6">
        <Loading />
      </div>
    );
  const admin = can("users.manage") || can("settings.manage");
  const links = [
    { href: "/", label: t("dashboard"), icon: LayoutDashboard, show: true },
    { href: "/assessments", label: t("assessments"), icon: ClipboardList, show: me.memberships.length > 0 || me.user.canLead },
    { href: "/library", label: t("library"), icon: BookOpen, show: can("library.read") },
    { href: "/reports/country", label: t("country"), icon: Globe2, show: me.memberships.length > 0 || me.user.canLead },
    { href: "/people", label: t("people"), icon: Users, show: can("users.manage") },
    { href: "/api-clients", label: t("apiClients"), icon: KeyRound, show: can("api_clients.manage") },
    { href: "/settings", label: t("settings"), icon: Settings, show: can("settings.manage") },
    { href: "/audit", label: t("audit"), icon: ScrollText, show: can("audit.read") || hasRole("supervisor") },
  ].filter((link) => link.show);
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const signOut = async () => {
    await call("logout").catch(() => undefined);
    window.dispatchEvent(new Event("qeit:signed-out"));
    router.replace("/sign-in");
  };
  const roleLabel = admin ? roles("it_admin") : can("library.manage") ? roles("library_admin") : me.memberships[0] ? roles(me.memberships[0].role) : me.user.canLead ? roles("assessment_lead") : "";
  return (
    <div className="min-h-screen bg-canvas">
      <header className="bg-iqas-navy text-white">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-4 px-4 md:px-8">
          <Link href="/" className="flex items-center gap-3">
            <img src={LOGO_SRC} alt="Project IQAS" className="h-8 w-auto" />
            <span className="h-6 w-px bg-white/15" aria-hidden />
            <span className="font-display text-base font-semibold">QEIT</span>
          </Link>
          <nav aria-label={t("main")} className="ml-4 hidden gap-1 md:flex">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={active(href) ? "page" : undefined}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${active(href) ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`}
              >
                <Icon size={16} aria-hidden /> {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <LanguageSwitch tone="dark" />
            <div className="hidden text-right sm:block">
              <p className="text-sm leading-5">{me.user.name}</p>
              <p className="text-xs leading-4 text-iqas-amber">{roleLabel}</p>
            </div>
            <button onClick={() => void signOut()} className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-white/85 hover:bg-white/10">
              <LogOut size={14} aria-hidden /> {tApp("signOut")}
            </button>
          </div>
        </div>
        <nav aria-label={t("main")} className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${active(href) ? "bg-white/10" : "text-white/70"}`}>
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[1320px] px-4 py-6 md:px-8 md:py-8">
        {me.user.mustChangePassword ? <ChangePassword required /> : children}
      </main>
    </div>
  );
}
