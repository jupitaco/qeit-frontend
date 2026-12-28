"use client";

import { useAuthContext } from "@/context/auth-context";
import { useModalContext } from "@/context/modal-context";
import {
  NavigationGroup,
  NavigationItem,
  useSiderbarContext,
} from "@/context/sidebar-context";
import { cn } from "cn";
import { KeyRound, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import DropdownWrapper from "../ui/dropdown/dropdown-wrapper";
import { CountBadge, UserInitialsAvatar } from "../ui/screens-uis";

export default function SidebarLinks() {
  const t = useTranslations("shell");

  const { navigation } = useSiderbarContext();
  const { currentUser } = useAuthContext();
  const roles = currentUser?.user.systemRoles ?? [];

  // Helper to evaluate OR-based roles
  const hasAccess = (item: NavigationItem) =>
    item.roles.length === 0 || item.roles.some((role) => roles?.includes(role));

  const visibleGroups: NavigationGroup[] = [];

  for (const label in navigation) {
    if (navigation[label].navList.some((item) => hasAccess(item))) {
      visibleGroups.push(navigation[label]);
    }
  }

  return (
    <nav className="flex flex-col gap-3 overflow-y-auto pb-5 h-screen no-scrollbar">
      {visibleGroups.map((group) => (
        <article key={group.label} className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase leading-4 tracking-[0.14em] text-white/65">
            {t(group.label)}
          </p>
          <ul className="flex flex-col gap-3">
            {group.navList.map((navs) => {
              return <SidebarLink key={navs.name} item={navs} />;
            })}
          </ul>
        </article>
      ))}
    </nav>
  );
}

export function SidebarLink({ item }: { item: NavigationItem }) {
  const t = useTranslations("shell");

  const pathname = usePathname();
  const isActive = !!item.href && pathname.startsWith(item.href);

  // Closing the mobile drawer is handled by SidebarWrapper, for every child.
  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex h-9.25 w-full items-center gap-3 rounded-xl px-3 text-sm leading-5 transition",
        isActive
          ? "bg-white font-medium text-ink"
          : "text-white/65 hover:bg-white/8 hover:text-white",
      )}
    >
      <item.icon
        size={20}
        strokeWidth={isActive ? 2 : 1.7}
        className={isActive ? "text-primary" : undefined}
        aria-hidden
      />
      <span className="min-w-0 flex-1 truncate">{t(`items.${item.name}`)}</span>
      {item.badge ? (
        <>
          <CountBadge tone="accent">{item.badge}</CountBadge>
          <span className="sr-only">{t("waiting", { count: item.badge })}</span>
        </>
      ) : null}
    </Link>
  );
}

export function AuthUserCard() {
  const t = useTranslations("shell");
  const tApp = useTranslations("app");
  const { push } = useRouter();

  const { currentUser } = useAuthContext();
  const { openModal } = useModalContext();

  return (
    <div className="relative border-t border-white/15 h-(--main-header-height) py-3">
      <DropdownWrapper
        trigger={
          <div className="flex w-full items-center gap-2.5 rounded-inner py-1 pl-1 pr-2 text-left hover:bg-white/6">
            <UserInitialsAvatar name={currentUser.user.name} />
            <span className="flex min-w-0 flex-1 flex-col whitespace-nowrap">
              <span className="truncate text-sm leading-5 text-white">
                {currentUser.user.name}
              </span>
              <span className="truncate text-[11px] leading-4 text-white/65">
                {currentUser.user.systemRoles.join(", ")}
              </span>
            </span>
          </div>
        }
        actions={[
          {
            label: t("changePassword"),
            onClick: () => push("/password"),
            icon: <KeyRound size={16} aria-hidden />,
            variant: "default",
          },
          {
            label: tApp("signOut"),
            onClick: () => openModal("logout"),
            icon: <LogOut size={16} aria-hidden />,
            variant: "destructive",
          },
        ]}
        itemClassName="py-3!"
      />
    </div>
  );
}
