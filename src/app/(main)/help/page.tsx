"use client";
import { useTranslations } from "next-intl";
import { BookOpen, ClipboardCheck, FileText, ShieldCheck, Users, WifiOff } from "lucide-react";
import { Callout, PageHeader, Section } from "@/components/ui";
import { useSession } from "@/lib/session";

const TOPICS = [
  { key: "answer", icon: ClipboardCheck },
  { key: "evidence", icon: FileText },
  { key: "review", icon: ShieldCheck },
  { key: "offline", icon: WifiOff },
  { key: "team", icon: Users },
  { key: "results", icon: BookOpen },
] as const;

const GUIDES = ["PRODUCT_GUIDE", "ADMIN_GUIDE", "IMPLEMENTATION_GUIDE", "SCORING", "SETUP_AI", "RUNBOOK"] as const;

/** Help & guides: how QEIT works for each role, and the guides that ship with it. No outside links: QEIT makes no outbound calls. */
export default function HelpPage() {
  const t = useTranslations("help");
  const roles = useTranslations("roles");
  const { me } = useSession();
  const myRoles = [...new Set(me?.memberships.map((m) => m.role) ?? [])];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("title")} description={t("intro")} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Section title={t("howTitle")} bodyClassName="p-0">
          <ul className="py-1.5">
            {TOPICS.map(({ key, icon: Icon }) => (
              <li key={key} className="flex items-start gap-3 px-4 py-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-subtle text-ink">
                  <Icon size={16} aria-hidden />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm leading-5 text-ink">{t(`topics.${key}.title`)}</span>
                  <span className="text-xs leading-5 text-muted">{t(`topics.${key}.body`)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>
        <div className="flex min-w-0 flex-col gap-4">
          {myRoles.length > 0 && (
            <Section title={t("yourRoles")}>
              <ul className="flex flex-col gap-2">
                {myRoles.map((r) => (
                  <li key={r} className="flex flex-col gap-0.5 rounded-[var(--radius-control)] border border-line bg-subtle px-3 py-2.5">
                    <span className="text-sm font-medium text-ink">{roles(r)}</span>
                    <span className="text-xs leading-5 text-muted">{t(`roleHelp.${r}`)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <Section title={t("guidesTitle")} description={t("guidesIntro")}>
            <ul className="flex flex-col gap-1 text-sm">
              {GUIDES.map((g) => (
                <li key={g} className="flex items-baseline justify-between gap-3">
                  <span className="text-ink">{t(`guides.${g}`)}</span>
                  <span className="font-mono text-xs text-muted">{g}.md</span>
                </li>
              ))}
            </ul>
          </Section>
          <Callout tone="info">{t("askNote")}</Callout>
        </div>
      </div>
    </div>
  );
}
