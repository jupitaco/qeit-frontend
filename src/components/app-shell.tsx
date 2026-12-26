"use client";
import { call } from "@/lib/api";
import { LOGO_SRC } from "@/lib/assets";
import { useSession } from "@/lib/session";
import { lastAssessment, useShell } from "@/lib/shell";
import {
  ChevronRight,
  ClipboardCheck,
  FileText,
  FlaskConical,
  FolderOpen,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  Settings,
  SlidersHorizontal,
  Target,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { LanguageMenu, useDismiss } from "./language-switch";
import { initialsOf, tintFor } from "./people";
import { Avatar, CountBadge } from "./ui";

/*
 * The app shell from the Figma design: the 256px iqas-navy Sidebar (fixed from 1024px, a drawer over a scrim below),
 * and the sticky 64px TopBar with the menu button, Breadcrumbs, the Sample data chip and the language switch.
 * Search and notifications are in the design but not in the API (X-01, X-02), so they are left out.
 */

type NavKey =
  | "overview"
  | "assessment"
  | "evidence"
  | "actions"
  | "reports"
  | "trends"
  | "team"
  | "configuration"
  | "settings"
  | "help";
type NavItem = { key: NavKey; href: string; icon: LucideIcon; badge?: number };
type Crumb = { label: string; href?: string };

const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

const ASSESSMENT_PAGES: Record<string, NavKey> = {
  evidence: "evidence",
  consents: "evidence",
  actions: "actions",
  results: "reports",
  summary: "reports",
  reports: "reports",
  trends: "trends",
  team: "team",
};
const ADMIN_PAGES: Record<string, NavKey> = {
  people: "team",
  institutions: "team",
  library: "configuration",
  "api-clients": "configuration",
  ai: "configuration",
  settings: "settings",
  audit: "settings",
  help: "help",
  reports: "trends",
};

function activeKey(segments: string[]): NavKey | null {
  const [first, second, third] = segments;
  if (!first) return "overview";
  if (first === "assessments") {
    if (!second || second === "new") return "assessment";
    if (!third) return "overview";
    return ASSESSMENT_PAGES[third] ?? "assessment";
  }
  return ADMIN_PAGES[first] ?? null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations("shell");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener.current?.focus();
    };
  }, [open]);
  return (
    <div className="flex min-h-screen bg-canvas">
      <div className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <Sidebar />
      </div>
      {open && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t("nav")}
        >
          <div
            className="animate-fade absolute inset-0 bg-[#141c38]/40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="animate-drawer absolute inset-y-0 left-0 w-64 max-w-[85vw]">
            <Sidebar onClose={() => setOpen(false)} />
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setOpen(true)} opener={opener} />
        <main
          id="main"
          tabIndex={-1}
          className="flex w-full min-w-0 flex-1 flex-col px-4 pb-8 pt-5 md:px-8 md:pb-10 md:pt-9"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

function useNav() {
  const { me, can, hasRole } = useSession();
  console.log("mes>>", me);
  const { assessment } = useShell();
  const pathname = usePathname();
  const [stored, setStored] = useState<string | null>(null);
  useEffect(() => setStored(lastAssessment()), [pathname]);
  const segments = pathname.split("/").filter(Boolean);
  const pathId =
    segments[0] === "assessments" && segments[1] && segments[1] !== "new"
      ? decodeURIComponent(segments[1])
      : null;
  const memberships = me?.memberships ?? [];
  const known = (id: string | null) =>
    Boolean(id && memberships.some((m) => m.assessmentId === id));
  const scopeId =
    pathId ?? (known(stored) ? stored : (memberships[0]?.assessmentId ?? null));
  const permsFor = (id: string | null) =>
    !id
      ? []
      : assessment?.id === id
        ? assessment.permissions
        : memberships
            .filter((m) => m.assessmentId === id)
            .flatMap((m) => m.permissions);
  const perms = permsFor(scopeId);
  const has = (...wanted: string[]) => wanted.some((p) => perms.includes(p));
  const scoped = (page: string) =>
    `/assessments/${encodeURIComponent(scopeId ?? "")}${page}`;
  const member = memberships.length > 0 || Boolean(me?.user.canLead);

  const workspace: (NavItem | false)[] = [
    { key: "overview", href: pathId ? scoped("") : "/", icon: LayoutDashboard },
    member && {
      key: "assessment",
      href: pathId
        ? has("response.write", "results.read_full")
          ? scoped("/criteria")
          : has("review.decide")
            ? scoped("/review")
            : "/assessments"
        : "/assessments",
      icon: ClipboardCheck,
      badge:
        pathId && assessment?.id === pathId ? assessment.waiting : undefined,
    },
    Boolean(scopeId) &&
      has("results.read_full", "evidence.upload") && {
        key: "evidence",
        href: scoped("/evidence"),
        icon: FolderOpen,
      },
    Boolean(scopeId) &&
      has("actions.manage", "results.read_full") && {
        key: "actions",
        href: scoped("/actions"),
        icon: Target,
      },
    Boolean(scopeId) &&
      has("results.read_full", "results.read_summary") && {
        key: "reports",
        href: scoped("/results"),
        icon: FileText,
      },
    Boolean(scopeId) && has("results.read_full", "results.read_summary")
      ? { key: "trends", href: scoped("/trends"), icon: LineChart }
      : member && { key: "trends", href: "/reports/country", icon: LineChart },
  ];
  const teamHref =
    pathId && permsFor(pathId).includes("members.manage")
      ? scoped("/team")
      : can("users.manage")
        ? "/people"
        : scopeId && has("members.manage")
          ? scoped("/team")
          : null;
  const configurationHref = can("library.read")
    ? "/library"
    : can("api_clients.manage")
      ? "/api-clients"
      : null;
  const settingsHref = can("settings.manage")
    ? "/settings"
    : can("audit.read") || hasRole("supervisor")
      ? "/audit"
      : null;
  const administration: (NavItem | false)[] = [
    Boolean(teamHref) && { key: "team", href: teamHref!, icon: Users },
    Boolean(configurationHref) && {
      key: "configuration",
      href: configurationHref!,
      icon: SlidersHorizontal,
    },
    Boolean(settingsHref) && {
      key: "settings",
      href: settingsHref!,
      icon: Settings,
    },
    { key: "help", href: "/help", icon: HelpCircle },
  ];
  const clean = (items: (NavItem | false)[]) =>
    items.filter((item): item is NavItem => Boolean(item));
  return {
    workspace: clean(workspace),
    administration: clean(administration),
    active: activeKey(segments),
    segments,
    pathId,
  };
}

function Sidebar({ onClose }: { onClose?: () => void }) {
  const t = useTranslations("shell");
  const tApp = useTranslations("app");
  const { workspace, administration, active } = useNav();
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (onClose) close.current?.focus();
  }, [onClose]);
  return (
    <nav
      aria-label={t("nav")}
      className="flex h-full w-full flex-col gap-4 overflow-y-auto bg-iqas-navy p-3"
    >
      <div className="flex items-center gap-2.5 px-1 pt-1">
        <Link
          href="/"
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg"
        >
          <img
            src={LOGO_SRC}
            alt="Project IQAS"
            width={90}
            height={36}
            className="h-9 w-[90px] shrink-0 object-contain"
          />
          <span aria-hidden className="h-7 w-px shrink-0 bg-white/15" />
          <span className="flex min-w-0 flex-1 flex-col whitespace-nowrap">
            <span className="font-display text-[22px] font-semibold leading-[22px] text-white">
              QEIT
            </span>
            <span className="truncate text-[11px] leading-4 text-white/65">
              {tApp("tagline")}
            </span>
          </span>
        </Link>
        {onClose && (
          <button
            ref={close}
            type="button"
            onClick={onClose}
            aria-label={t("closeMenu")}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white"
          >
            <X size={16} aria-hidden />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <NavGroup label={t("workspace")} items={workspace} active={active} />
        <NavGroup
          label={t("administration")}
          items={administration}
          active={active}
        />
      </div>
      <ProfileMenu />
    </nav>
  );
}

function NavGroup({
  label,
  items,
  active,
}: {
  label: string;
  items: NavItem[];
  active: NavKey | null;
}) {
  const t = useTranslations("shell");
  if (!items.length) return null;
  return (
    <div className="flex flex-col gap-0.5">
      <p className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase leading-4 tracking-[0.14em] text-white/65">
        {label}
      </p>
      <ul className="flex flex-col gap-0.5">
        {items.map(({ key, href, icon: Icon, badge }) => {
          const current = active === key;
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cx(
                  "flex h-[37px] w-full items-center gap-3 rounded-[var(--radius-control)] px-3 text-sm leading-5 transition",
                  current
                    ? "bg-white font-medium text-ink"
                    : "text-white/65 hover:bg-white/[0.08] hover:text-white",
                )}
              >
                <Icon
                  size={20}
                  strokeWidth={current ? 2 : 1.7}
                  className={current ? "text-primary" : undefined}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate">
                  {t(`items.${key}`)}
                </span>
                {badge ? (
                  <>
                    <CountBadge tone="accent">{badge}</CountBadge>
                    <span className="sr-only">
                      {t("waiting", { count: badge })}
                    </span>
                  </>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The person signed in, at the foot of the Sidebar; it opens their account menu. */
function ProfileMenu() {
  const t = useTranslations("shell");
  const tApp = useTranslations("app");
  const roles = useTranslations("roles");
  const { me, can } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useDismiss(open, wrap, () => setOpen(false));
  if (!me) return null;
  const role =
    can("users.manage") || can("settings.manage")
      ? roles("it_admin")
      : can("library.manage")
        ? roles("library_admin")
        : me.memberships[0]
          ? roles(me.memberships[0].role)
          : me.user.canLead
            ? roles("assessment_lead")
            : "";
  const signOut = async () => {
    await call("logout").catch(() => undefined);
    window.dispatchEvent(new Event("qeit:signed-out"));
    router.replace("/sign-in?signedOut=1");
  };
  return (
    <div ref={wrap} className="relative border-t border-white/15 pt-3">
      {open && (
        <div
          id={menuId}
          className="animate-in absolute bottom-full left-0 z-40 mb-2 w-full rounded-[var(--radius-control)] border border-line bg-white p-2 shadow-[var(--shadow-float)]"
        >
          <p className="truncate px-2 pb-2 pt-1 text-xs leading-4 text-muted">
            {me.user.email}
          </p>
          <Link
            href="/password"
            onClick={() => setOpen(false)}
            className="flex h-9 items-center gap-2 rounded-[var(--radius-inner)] px-2 text-sm text-ink hover:bg-subtle"
          >
            <KeyRound size={16} className="text-muted" aria-hidden />{" "}
            {t("changePassword")}
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex h-9 w-full items-center gap-2 rounded-[var(--radius-inner)] px-2 text-left text-sm text-ink hover:bg-subtle"
          >
            <LogOut size={16} className="text-muted" aria-hidden />{" "}
            {tApp("signOut")}
          </button>
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-[var(--radius-inner)] py-1 pl-1 pr-2 text-left hover:bg-white/[0.06]"
      >
        <Avatar
          initials={initialsOf(me.user.name)}
          color={tintFor(me.user.id)}
          size="sm"
        />
        <span className="flex min-w-0 flex-1 flex-col whitespace-nowrap">
          <span className="truncate text-sm leading-5 text-white">
            {me.user.name}
          </span>
          <span className="truncate text-[11px] leading-4 text-white/65">
            {role}
          </span>
        </span>
      </button>
    </div>
  );
}

function TopBar({
  onMenu,
  opener,
}: {
  onMenu: () => void;
  opener: React.RefObject<HTMLButtonElement | null>;
}) {
  const t = useTranslations("shell");
  const crumbs = useCrumbs();
  const { assessment, sample } = useShell();
  const { pathId } = useNav();
  const showSample = pathId
    ? Boolean(assessment?.id === pathId && assessment.sample)
    : sample;
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          ref={opener}
          type="button"
          onClick={onMenu}
          aria-label={t("openMenu")}
          className="-ml-1 grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-control)] text-ink hover:bg-subtle lg:hidden"
        >
          <Menu size={24} strokeWidth={1.7} aria-hidden />
        </button>
        <nav aria-label={t("breadcrumb")} className="min-w-0">
          <ol className="flex min-w-0 items-center gap-1">
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              return (
                <li
                  key={`${crumb.label}-${index}`}
                  className={cx(
                    "min-w-0 items-center gap-1",
                    last ? "flex" : "hidden sm:flex",
                  )}
                >
                  {last ? (
                    <span
                      aria-current="page"
                      className="truncate text-base font-medium leading-7 tracking-[-0.01em] text-ink md:text-lg"
                    >
                      {crumb.label}
                    </span>
                  ) : crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="truncate whitespace-nowrap text-base leading-7 tracking-[-0.01em] text-muted hover:text-ink md:text-lg"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="truncate whitespace-nowrap text-base leading-7 tracking-[-0.01em] text-muted md:text-lg">
                      {crumb.label}
                    </span>
                  )}
                  {!last && (
                    <ChevronRight
                      size={20}
                      strokeWidth={1.7}
                      className="shrink-0 text-muted"
                      aria-hidden
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        {showSample && (
          <span className="hidden h-6 shrink-0 items-center gap-1.5 rounded-md border border-line bg-white px-2 text-xs leading-4 text-[#5a3f8c] md:inline-flex">
            <FlaskConical size={12} aria-hidden /> {t("sample")}
          </span>
        )}
      </div>
      <LanguageMenu />
    </header>
  );
}

function useCrumbs(): Crumb[] {
  const t = useTranslations("shell");
  const { me } = useSession();
  const { assessment, leaf } = useShell();
  const { segments } = useNav();
  const root: Crumb = {
    label: me?.user.institution?.name ?? "QEIT",
    href: "/",
  };
  const [first, second, third, fourth] = segments;
  const admin = { label: t("crumbs.administration") };
  const page = (key: string) => ({ label: t(`crumbs.${key}`) });
  let rest: Crumb[];
  if (!first) rest = [page("overview")];
  else if (first === "assessments") {
    if (!second) rest = [page("assessments")];
    else if (second === "new")
      rest = [
        { label: t("crumbs.assessments"), href: "/assessments" },
        page("newAssessment"),
      ];
    else {
      const id = decodeURIComponent(second);
      const title =
        assessment?.id === id
          ? assessment.title
          : (me?.memberships.find((m) => m.assessmentId === id)
              ?.assessmentTitle ?? "…");
      const head: Crumb = { label: title, href: `/assessments/${second}` };
      const leafCrumb = !third
        ? page("overview")
        : third === "criteria" && fourth
          ? { label: decodeURIComponent(fourth) }
          : t.has(`crumbs.${third}`)
            ? page(third)
            : { label: third };
      rest = [head, leafCrumb];
    }
  } else if (first === "reports" && second === "country")
    rest = [page("country")];
  else if (
    [
      "people",
      "institutions",
      "library",
      "api-clients",
      "settings",
      "audit",
      "ai",
    ].includes(first)
  )
    rest = [admin, page(first)];
  else rest = [t.has(`crumbs.${first}`) ? page(first) : { label: first }];
  if (leaf) rest = [...rest.slice(0, -1), { label: leaf }];
  return [root, ...rest];
}
