"use client";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, BookOpen, ClipboardList, Settings, Users } from "lucide-react";
import { Button, EmptyState, PageHeader, ProgressBar, Section, StatTile } from "@/components/ui";
import { ErrorBox, Loading, StatusBadge } from "@/components/common";
import { formatDateTime, formatDecimal } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import { useSession } from "@/lib/session";
import type { DashboardCard } from "@/lib/types";

/** Role-specific cards from GET /dashboard (one per assessment and role, plus administration). */
export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const { me } = useSession();
  const { data, error, loading, reload } = useCall("getDashboard", {});
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data || !me) return null;
  return (
    <>
      <PageHeader title={t("welcome", { name: me.user.name })} />
      {data.cards.length === 0 ? (
        <EmptyState icon={ClipboardList} title={t("nothing")} body={t("nothingBody")} action={me.user.canLead ? <Link href="/assessments/new"><Button>{t("start")}</Button></Link> : undefined} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {data.cards.map((card, i) => (
            <Card key={i} card={card} />
          ))}
        </div>
      )}
    </>
  );
}

function Card({ card }: { card: DashboardCard }) {
  const t = useTranslations("dashboard");
  const roles = useTranslations("roles");
  const locale = useLocale();
  if (card.kind === "admin")
    return (
      <Section title={roles("it_admin")} action={<Link href="/people" className="text-sm text-primary hover:underline">{t("manageUsers")}</Link>}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label={t("usersActive")} value={card.users.active} icon={Users} />
          <StatTile label={t("usersInvited")} value={card.users.invited} />
          <StatTile label={t("usersLocked")} value={card.users.locked} />
          <StatTile label={t("sessions")} value={`${card.activeSessions} / ${card.maxConcurrentUsers}`} />
        </div>
        <p className="mt-3 text-sm text-muted">{card.ai.enabled ? t("aiOn") : t("aiOff")}</p>
        <div className="mt-3 flex gap-2">
          <Link href="/settings"><Button size="sm" variant="secondary" icon={Settings}>{t("manageSettings")}</Button></Link>
        </div>
      </Section>
    );
  if (card.kind === "library")
    return (
      <Section title={roles("library_admin")}>
        <div className="grid grid-cols-2 gap-3">
          <StatTile label={t("libraryVersions")} value={card.versions} icon={BookOpen} />
          <StatTile label={t("defaultLibrary")} value={card.defaultLibrary ?? "—"} />
        </div>
        <p className="mt-3 text-sm text-muted">{t("lastReload", { at: formatDateTime(card.lastReloadAt, locale) })}</p>
      </Section>
    );
  const open = (
    <Link href={`/assessments/${card.assessmentId}`} className="flex items-center gap-1 text-sm text-primary hover:underline">
      {t("open")} <ArrowRight size={14} aria-hidden />
    </Link>
  );
  const title = (
    <span className="flex flex-wrap items-center gap-2">
      {card.title} <StatusBadge status={card.status} />
    </span>
  );
  switch (card.kind) {
    case "lead": {
      const answered = card.progressByDimension.reduce((n, d) => n + d.answered, 0);
      const total = card.progressByDimension.reduce((n, d) => n + d.total, 0);
      return (
        <Section title={title} description={roles("assessment_lead")} action={open}>
          <ProgressBar value={(answered / Math.max(1, total)) * 100} label={t("answered", { answered, total })} />
          <p className="mt-1 text-xs text-muted">{t("answered", { answered, total })}</p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <StatTile label={t("submitted")} value={card.review.submitted} />
            <StatTile label={t("approved")} value={card.review.approved} />
            <StatTile label={t("rejected")} value={card.review.rejected} />
          </div>
          {card.openConflicts > 0 && <p className="mt-3 text-sm text-[#7a4f08]">{t("conflicts", { count: card.openConflicts })}</p>}
        </Section>
      );
    }
    case "owner":
      return (
        <Section title={title} description={roles("criterion_owner")} action={open}>
          <ProgressBar value={(card.answered / Math.max(1, card.assigned)) * 100} label={t("answered", { answered: card.answered, total: card.assigned })} />
          <p className="mt-1 text-xs text-muted">{t("answered", { answered: card.answered, total: card.assigned })}</p>
          {card.rejected.length > 0 && (
            <ul className="mt-3 flex flex-col gap-1 text-sm">
              {card.rejected.map((r) => (
                <li key={r.criterionId} className="rounded-lg border border-[#e5c3b9] bg-danger-soft px-3 py-2">
                  <Link href={`/assessments/${card.assessmentId}/criteria/${r.criterionId}`} className="font-medium hover:underline">{r.criterionId}</Link>
                  {r.reason && <span className="text-muted"> · {r.reason}</span>}
                </li>
              ))}
            </ul>
          )}
        </Section>
      );
    case "reviewer":
      return (
        <Section title={title} description={roles("quality_reviewer")} action={<Link href={`/assessments/${card.assessmentId}/review`} className="text-sm text-primary hover:underline">{t("openQueue")}</Link>}>
          <StatTile label={t("queue")} value={card.queueSize} />
        </Section>
      );
    case "authority":
      return (
        <Section title={title} description={roles("review_authority")} action={open}>
          <ProgressBar value={(card.approved / Math.max(1, card.total)) * 100} label={t("approvedOf", { approved: card.approved, total: card.total })} />
          <p className="mt-1 text-xs text-muted">{t("approvedOf", { approved: card.approved, total: card.total })}</p>
          <p className="mt-3 text-sm">{card.readyToValidate ? t("ready") : t("notReady")}</p>
        </Section>
      );
    case "supervisor":
    case "participant":
      return (
        <Section title={title} description={roles(card.kind)} action={open}>
          <StatTile label={t("composite")} value={card.composite?.score ? formatDecimal(card.composite.score, locale, 1) : "—"} hint={card.composite?.band ?? undefined} />
        </Section>
      );
    case "executive":
      return (
        <Section title={title} description={roles("executive")} action={<Link href={`/assessments/${card.assessmentId}/results`} className="text-sm text-primary hover:underline">{t("openResults")}</Link>}>
          <ol className="flex flex-col gap-2">
            {card.topGaps.map((g) => (
              <li key={g.rank} className="rounded-lg border border-[#f0d9a8] bg-[#fff6e3] px-3 py-2 text-sm">{g.rank}. {g.plainText}</li>
            ))}
          </ol>
        </Section>
      );
  }
}
