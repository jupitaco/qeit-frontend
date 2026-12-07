import { Suspense, useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { RotateCcw, UserRound } from "lucide-react";
import { SessionProvider, useSession } from "@/lib/session";
import { api, type User } from "@/lib/api";
import { Loading } from "@/components/common";
import SignInPage from "@/app/sign-in/page";
import InvitePage from "@/app/invite/[token]/page";
import AppLayout from "@/app/(app)/layout";
import DashboardPage from "@/app/(app)/page";
import AssessmentsPage from "@/app/(app)/assessments/page";
import NewAssessmentPage from "@/app/(app)/assessments/new/page";
import AssessmentLayout from "@/app/(app)/assessments/[id]/layout";
import CriteriaPage from "@/app/(app)/assessments/[id]/page";
import CriterionPage from "@/app/(app)/assessments/[id]/criteria/[criterionId]/page";
import TeamPage from "@/app/(app)/assessments/[id]/team/page";
import ReviewPage from "@/app/(app)/assessments/[id]/review/page";
import ResultsPage from "@/app/(app)/assessments/[id]/results/page";
import FilesPage from "@/app/(app)/assessments/[id]/files/page";
import ActivityPage from "@/app/(app)/assessments/[id]/activity/page";
import PeoplePage from "@/app/(app)/people/page";
import SettingsPage from "@/app/(app)/settings/page";
import AuditPage from "@/app/(app)/audit/page";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";
import pt from "../../messages/pt.json";
import { getLocation, navigate, subscribe } from "./shims/router-store";
import { DEMO_PASSWORD, TEAM } from "./backend/seed";

type Shell = "none" | "app" | "assessment";
type Page = ComponentType<any>;
const ROUTES: [string, Page, Shell][] = [
  ["/sign-in", SignInPage, "none"],
  ["/invite/:token", InvitePage, "none"],
  ["/", DashboardPage, "app"],
  ["/assessments", AssessmentsPage, "app"],
  ["/assessments/new", NewAssessmentPage, "app"],
  ["/assessments/:id", CriteriaPage, "assessment"],
  ["/assessments/:id/criteria/:criterionId", CriterionPage, "assessment"],
  ["/assessments/:id/team", TeamPage, "assessment"],
  ["/assessments/:id/review", ReviewPage, "assessment"],
  ["/assessments/:id/results", ResultsPage, "assessment"],
  ["/assessments/:id/files", FilesPage, "assessment"],
  ["/assessments/:id/activity", ActivityPage, "assessment"],
  ["/people", PeoplePage, "app"],
  ["/settings", SettingsPage, "app"],
  ["/audit", AuditPage, "app"],
];
const compiled = ROUTES.map(([path, page, shell]) => {
  const keys: string[] = [];
  const pattern = new RegExp(`^${path.replace(/:([A-Za-z]+)/g, (_m, key) => (keys.push(key), "([^/]+)"))}$`);
  return { pattern, keys, page, shell };
});

/** The pages read their parameters with React's use(), as in Next; give each a settled promise. */
const paramCache = new Map<string, Promise<Record<string, string>>>();
const paramsFor = (values: Record<string, string>) => {
  const key = JSON.stringify(values);
  let promise = paramCache.get(key);
  if (!promise) {
    promise = Promise.resolve(values);
    Object.assign(promise, { status: "fulfilled", value: values });
    paramCache.set(key, promise);
  }
  return promise;
};

function Routed() {
  const { pathname } = useSyncExternalStore(subscribe, getLocation);
  for (const route of compiled) {
    const match = route.pattern.exec(pathname);
    if (!match) continue;
    const values = Object.fromEntries(route.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])]));
    const Page = route.page;
    let element: ReactNode = <Page key={pathname} params={paramsFor(values)} />;
    if (route.shell === "assessment") element = <AssessmentLayout key={values.id} params={paramsFor({ id: values.id })}>{element}</AssessmentLayout>;
    if (route.shell !== "none") element = <AppLayout>{element}</AppLayout>;
    return element;
  }
  navigate("/", true);
  return null;
}

const BAR_TEXT = {
  en: { label: "QEIT demo", note: "Invented sample data, kept in this browser only.", as: "Sign in as", reset: "Start over", roles: { lead: "Lead", owner: "Owner", reviewer: "Reviewer", authority: "Authority", executive: "Executive", admin: "Administrator" } },
  fr: { label: "Démo QEIT", note: "Données fictives, conservées dans ce navigateur uniquement.", as: "Se connecter en tant que", reset: "Recommencer", roles: { lead: "Responsable", owner: "Resp. de dimension", reviewer: "Réviseur", authority: "Autorité", executive: "Dirigeant", admin: "Administrateur" } },
  pt: { label: "Demonstração QEIT", note: "Dados fictícios, guardados apenas neste navegador.", as: "Entrar como", reset: "Recomeçar", roles: { lead: "Responsável", owner: "Resp. de dimensão", reviewer: "Revisor", authority: "Autoridade", executive: "Executivo", admin: "Administrador" } },
};

function DemoBar({ locale, onReset }: { locale: keyof typeof BAR_TEXT; onReset: () => void }) {
  const { user, signIn } = useSession();
  const text = BAR_TEXT[locale];
  const become = async (key: (typeof TEAM)[number]["key"]) => {
    const person = TEAM.find((p) => p.key === key)!;
    await api("/auth/sign-out", { method: "POST" }).catch(() => undefined);
    const me = await api<{ user: User; permissions: string[] }>("/auth/sign-in", { body: { email: person.email, password: DEMO_PASSWORD } });
    signIn(me.user, me.permissions);
    navigate("/");
  };
  return (
    <div className="border-b border-[#f0d9a8] bg-[#fff6e3] text-[#7a4f08]">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 text-xs md:px-8">
        <strong className="font-semibold">{text.label}</strong>
        <span>{text.note}</span>
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          <UserRound size={13} aria-hidden /> {text.as}:
          {(["lead", "owner", "reviewer", "authority", "executive", "admin"] as const).map((key) => {
            const person = TEAM.find((p) => p.key === key)!;
            const current = user?.email === person.email;
            return (
              <button
                key={key}
                onClick={() => void become(key)}
                aria-pressed={current}
                title={person.name}
                className={`rounded-md border px-2 py-1 ${current ? "border-[#7a4f08] bg-[#7a4f08] text-white" : "border-[#f0d9a8] bg-white hover:border-[#7a4f08]"}`}
              >
                {text.roles[key]}
              </button>
            );
          })}
          <button onClick={onReset} className="ml-1 flex items-center gap-1 rounded-md px-2 py-1 hover:bg-white">
            <RotateCcw size={12} aria-hidden /> {text.reset}
          </button>
        </span>
      </div>
    </div>
  );
}

const MESSAGES = { en, fr, pt };
const browserLocale = (): keyof typeof MESSAGES => {
  const lang = (navigator.language || "en").slice(0, 2);
  return lang === "fr" || lang === "pt" ? lang : "en";
};

export function DemoApp({ onReset }: { onReset: () => void }) {
  const [locale, setLocale] = useState<keyof typeof MESSAGES>(browserLocale);
  useEffect(() => {
    const change = (event: Event) => {
      const next = (event as CustomEvent<string>).detail;
      if (next === "en" || next === "fr" || next === "pt") setLocale(next);
    };
    window.addEventListener("qeit:language", change);
    return () => window.removeEventListener("qeit:language", change);
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <IntlProvider locale={locale} messages={MESSAGES[locale]} timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}>
      <a href="#main" className="skip-link">{MESSAGES[locale].app.skip}</a>
      <SessionProvider>
        <DemoBar locale={locale} onReset={onReset} />
        <Suspense fallback={<div className="mx-auto max-w-6xl px-6"><Loading /></div>}>
          <Routed />
        </Suspense>
      </SessionProvider>
    </IntlProvider>
  );
}
