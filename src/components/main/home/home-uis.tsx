"use client";
import {
  ActivityList,
  DomainProgress,
  ReviewStatus,
} from "@/components/main/assessments/assessment-parts";

import { ButtonLink, PageHeader, Section, StatTile } from "@/components/ui";
import { useAuthContext } from "@/context/auth-context";
import { AuditType } from "@/types/admin";
import { FullAssessmentType, LeadCardType } from "@/types/assessments";
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  ClipboardCheck,
  Download,
  Send,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

/** Overview · assessment lead. */
export function LeadHome({
  card,
  full,
  audit,
}: {
  card: LeadCardType;
  full?: FullAssessmentType;
  audit: AuditType[];
}) {
  const { greeting } = useAuthContext();
  const t = useTranslations("home");
  const ts = useTranslations("status");

  const answered = card.progressByDimension.reduce((n, d) => n + d.answered, 0);
  const total = card.progressByDimension.reduce((n, d) => n + d.total, 0);

  const base = `/assessments/${card.assessmentId}`;

  const attention = [
    card.openConflicts > 0 && {
      icon: AlertTriangle,
      title: t("attention.conflicts", { count: card.openConflicts }),
      detail: t("attention.conflictsDetail"),
      href: `${base}/files#import`,
    },
    card.review.rejected > 0 && {
      icon: Undo2,
      title: t("attention.returned", { count: card.review.rejected }),
      detail: t("attention.returnedDetail"),
      href: `${base}/criteria`,
    },
    full &&
      full.assessment.permissionRequired &&
      !full.assessment.permission && {
        icon: ShieldCheck,
        title: t("attention.permission"),
        detail: t("attention.permissionDetail"),
        href: base,
      },
    full &&
      full.assessment.allowedTransitions.includes("submit-for-review") &&
      answered === total &&
      total > 0 && {
        icon: Send,
        title: t("attention.submit"),
        detail: t("attention.submitDetail"),
        href: base,
      },
  ].filter(Boolean) as {
    icon: typeof Undo2;
    title: string;
    detail: string;
    href: string;
  }[];

  return (
    <>
      <PageHeader
        title={greeting}
        description={t("leadIntro", {
          title: card.title,
          status: ts(card.status).toLowerCase(),
        })}
        actions={
          <>
            <ButtonLink
              href={`${base}/files`}
              variant="secondary"
              icon={Download}
            >
              {t("offline")}
            </ButtonLink>
            <ButtonLink href={base} icon={ArrowUpRight}>
              {t("openAssessment")}
            </ButtonLink>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <StatTile
          icon={ClipboardCheck}
          label={t("answered")}
          value={t("ofTotal", { n: answered, total })}
          hint={t("stillOpen", { count: Math.max(0, total - answered) })}
        />
        <StatTile
          icon={Send}
          label={t("waitingReview")}
          value={card.review.submitted}
          hint={t("waitingReviewHint")}
        />
        <StatTile
          icon={Undo2}
          label={t("returned")}
          value={card.review.rejected}
          hint={t("returnedHint")}
        />
        <StatTile
          icon={AlertTriangle}
          label={t("conflicts")}
          value={card.openConflicts}
          hint={t("conflictsHint")}
        />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section
            title={t("attention.title")}
            description={t("attention.intro")}
            bodyClassName="p-0"
          >
            {attention.length ? (
              <ul className="py-1.5">
                {attention.map((item) => (
                  <LinkRow key={item.title} {...item} />
                ))}
              </ul>
            ) : (
              <p className="px-4 py-4 text-sm text-muted">
                {t("attention.none")}
              </p>
            )}
          </Section>

          {full && (
            <DomainProgress
              full={full}
              title={t("progressTitle")}
              intro={t("progressIntro")}
            />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {full && (
            <ReviewStatus
              counts={full.review}
              total={full.assessment.progress.criteria}
            />
          )}
          <Section title={t("activityTitle")}>
            {audit ? (
              <ActivityList items={audit} empty={t("activityNone")} />
            ) : (
              <p className="text-sm text-muted">…</p>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}

// export function LibraryCard({ card }: { card: LiberaryCard<"library"> }) {
//   const t = useTranslations("home");
//   const roles = useTranslations("roles");
//   const locale = useLocale();
//   return (
//     <Section
//       title={roles("library_admin")}
//       action={<StatusBadge status="active" />}
//     >
//       <div className="flex flex-col gap-2">
//         <Fact label={t("libraryVersions")} value={String(card.versions)} />
//         <Fact label={t("defaultLibrary")} value={card.defaultLibrary ?? "—"} />
//         <Fact
//           label={t("lastReload")}
//           value={
//             card.lastReloadAt ? formatDateTime(card.lastReloadAt, locale) : "—"
//           }
//         />
//         <div className="pt-1">
//           <ButtonLink href="/library" size="sm" variant="secondary">
//             {t("openLibrary")}
//           </ButtonLink>
//         </div>
//       </div>
//     </Section>
//   );
// }

/** A row that opens something: an icon in a subtle square, a title and a detail line, and a chevron. */
function LinkRow({
  icon: Icon,
  title,
  detail,
  href,
}: {
  icon: typeof Undo2;
  title: string;
  detail: string;
  href: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3 px-4 py-2 hover:bg-subtle"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-subtle text-ink">
          <Icon size={16} aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm leading-5 text-ink">{title}</span>
          <span className="truncate text-xs leading-4 text-muted">
            {detail}
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-ink" aria-hidden />
      </Link>
    </li>
  );
}
