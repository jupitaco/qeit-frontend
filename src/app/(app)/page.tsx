"use client";
import { ErrorBox, PageSkeleton } from "@/components/common";
import {
  AdminHome,
  ExecutiveHome,
  LeadHome,
  LibraryCard,
  OwnerHome,
  RoleCard,
} from "@/components/main/home/home-uis";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { useSession } from "@/lib/session";
import { useShellSample } from "@/lib/shell";
import type { DashboardCard } from "@/lib/types";
import { useCall } from "@/lib/use-api";
import { partOfDay } from "@/utils/helpers";
import { ClipboardList, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

type Card<K extends DashboardCard["kind"]> = Extract<
  DashboardCard,
  { kind: K }
>;

/**
 * Overview (Figma "Overview · …"): one focused view for the role that matters most — the lead's assessment, the
 * owner's criteria, the executive's results, the administrator's workspace health — and a card for every other role.
 */
export default function HomePage() {
  const t = useTranslations("home");
  const { me } = useSession();
  const dashboard = useCall("getDashboard", {});

  const cards = dashboard.data?.cards ?? [];
  const lead = cards.find((c): c is Card<"lead"> => c.kind === "lead");
  const owner = cards.find((c): c is Card<"owner"> => c.kind === "owner");
  const executive = cards.find(
    (c): c is Card<"executive"> => c.kind === "executive",
  );
  const admin = cards.find((c): c is Card<"admin"> => c.kind === "admin");
  const library = cards.find((c): c is Card<"library"> => c.kind === "library");
  const focus = lead ?? owner;
  const full = useCall(
    "getAssessmentFull",
    focus ? { params: { id: focus.assessmentId } } : null,
  );
  useShellSample(full.data?.library.status === "demo");
  if (dashboard.loading && !dashboard.data) return <PageSkeleton />;
  if (dashboard.error)
    return <ErrorBox error={dashboard.error} onRetry={dashboard.reload} />;
  if (!me) return null;
  const main =
    lead ??
    owner ??
    executive ??
    (admin && !cards.some((c) => "assessmentId" in c) ? admin : undefined);
  const others = cards.filter(
    (c): c is Exclude<DashboardCard, Card<"admin"> | Card<"library">> =>
      c !== main && c.kind !== "admin" && c.kind !== "library",
  );
  const greeting = t(`greeting.${partOfDay()}`, {
    name: me.user.name.split(/\s+/)[0] ?? me.user.name,
  });
  return (
    <div className="flex flex-col gap-4">
      {cards.length === 0 ? (
        <>
          <PageHeader title={greeting} description={t("firstRunIntro")} />
          <EmptyState
            icon={ClipboardList}
            title={t("nothing")}
            body={me.user.canLead ? t("nothingLead") : t("nothingBody")}
            action={
              me.user.canLead ? (
                <ButtonLink href="/assessments/new" icon={Plus}>
                  {t("start")}
                </ButtonLink>
              ) : undefined
            }
          />
        </>
      ) : main?.kind === "lead" ? (
        <LeadHome card={main} full={full.data} greeting={greeting} />
      ) : main?.kind === "owner" ? (
        <OwnerHome card={main} full={full.data} />
      ) : main?.kind === "executive" ? (
        <ExecutiveHome card={main} />
      ) : main?.kind === "admin" ? (
        <AdminHome card={main} library={library} />
      ) : (
        <PageHeader title={greeting} description={t("cardsIntro")} />
      )}
      {(others.length > 0 || (library && main?.kind !== "admin")) && (
        <>
          {main && (
            <h2 className="pt-2 text-base font-medium text-ink">
              {t("otherRoles")}
            </h2>
          )}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {others.map((card, i) => (
              <RoleCard key={`${card.kind}-${i}`} card={card} />
            ))}
            {library && main?.kind !== "admin" && (
              <LibraryCard card={library} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
