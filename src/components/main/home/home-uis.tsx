"use client";
import {
  ActivityList,
  DomainProgress,
  ProgressRow,
  ReviewStatus,
} from "@/components/assessment-parts";
import {
  BandBadge,
  ErrorBox,
  LevelBadge,
  StatusBadge,
} from "@/components/common";
import {
  Badge,
  ButtonLink,
  Callout,
  Fact,
  PageHeader,
  Section,
  StatTile,
} from "@/components/ui";
import { useAuthContext } from "@/context/auth-context";
import { criterionName } from "@/lib/assessment-context";
import { formatDateTime, formatDecimal } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { DashboardCard, Full } from "@/lib/types";
import { useCall } from "@/lib/use-api";
import { FullAssessmentType, LeadCardType } from "@/types/assessments";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileText,
  Info,
  ListChecks,
  LogIn,
  Paperclip,
  PenLine,
  Send,
  ShieldCheck,
  Sparkles,
  Undo2,
  UserPlus,
  Users,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useMemo } from "react";

type Card<K extends DashboardCard["kind"]> = Extract<
  DashboardCard,
  { kind: K }
>;

/** Overview · assessment lead. */
export function LeadHome({
  card,
  full,
}: {
  card: LeadCardType;
  full?: FullAssessmentType;
}) {
  const { greeting } = useAuthContext();
  const t = useTranslations("home");
  const ts = useTranslations("status");

  const answered = card.progressByDimension.reduce((n, d) => n + d.answered, 0);
  const total = card.progressByDimension.reduce((n, d) => n + d.total, 0);
  const audit = useCall("listAudit", {
    query: { assessmentId: card.assessmentId, limit: 3 },
  });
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
            {audit.data ? (
              <ActivityList
                items={audit.data.items}
                empty={t("activityNone")}
              />
            ) : (
              <p className="text-sm text-muted">…</p>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}

/** Overview · criterion owner: "Your criteria". */
export function OwnerHome({
  card,
  full,
}: {
  card: Card<"owner">;
  full: Full | null;
}) {
  const t = useTranslations("home");
  const tc = useTranslations("criteria");
  const { me } = useSession();
  const base = `/assessments/${card.assessmentId}`;
  const dims =
    me?.memberships.find(
      (m) =>
        m.assessmentId === card.assessmentId && m.role === "criterion_owner",
    )?.dimensionCodes ?? null;
  const mine = useMemo(() => {
    if (!full) return [];
    return full.library.dimensions.filter(
      (d) => !dims || dims.includes(d.code),
    );
  }, [full, dims]);
  const answeredIds = new Set(full?.responses.map((r) => r.criterionId) ?? []);
  const next = mine
    .flatMap((d) =>
      d.criteria.filter(
        (c) => c.status !== "retired" && !answeredIds.has(c.id),
      ),
    )
    .slice(0, 4);
  const drafts = new Set(
    full?.responses
      .filter((r) => r.status === "draft")
      .map((r) => r.criterionId) ?? [],
  );
  const myIds = new Set(mine.flatMap((d) => d.criteria.map((c) => c.id)));
  const myEvidence =
    full?.evidence.filter(
      (e) => e.status === "active" && myIds.has(e.criterionId),
    ) ?? [];
  const files = myEvidence.filter((e) => e.kind === "file").length;
  const span = dims?.length
    ? dims.length > 2
      ? `${dims[0]}–${dims[dims.length - 1]}`
      : dims.join(", ")
    : null;
  const firstNext = next[0];
  return (
    <>
      <PageHeader
        title={t("ownerTitle")}
        description={
          span ? t("ownerIntro", { title: card.title, dims: span }) : card.title
        }
        actions={
          <>
            {full?.permissions.includes("workbook.generate") && (
              <ButtonLink
                href={`${base}/files`}
                variant="secondary"
                icon={Download}
              >
                {t("offline")}
              </ButtonLink>
            )}
            <ButtonLink
              href={
                firstNext
                  ? `${base}/criteria/${firstNext.id}`
                  : `${base}/criteria`
              }
              icon={ArrowUpRight}
            >
              {t("continue")}
            </ButtonLink>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <StatTile
          icon={ListChecks}
          label={t("assigned")}
          value={card.assigned}
          hint={
            mine.length ? t("inDimensions", { count: mine.length }) : undefined
          }
        />
        <StatTile
          icon={ClipboardCheck}
          label={t("answered")}
          value={card.answered}
          hint={t("stillToAnswer", {
            count: Math.max(0, card.assigned - card.answered),
          })}
        />
        <StatTile
          icon={Undo2}
          label={t("returnedToYou")}
          value={card.rejected.length}
          hint={t("returnedToYouHint")}
        />
        <StatTile
          icon={Paperclip}
          label={t("yourEvidence")}
          value={myEvidence.length}
          hint={
            myEvidence.length
              ? t("evidenceHint", { files, refs: myEvidence.length - files })
              : "—"
          }
        />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          {card.rejected.length > 0 && (
            <Section
              title={t("returnedTitle")}
              description={t("returnedIntro")}
              bodyClassName="p-0"
            >
              <div className="overflow-x-auto" tabIndex={0}>
                <table className="qt">
                  <thead>
                    <tr>
                      <th>{tc("criterion")}</th>
                      <th>{t("reason")}</th>
                      <th>
                        <span className="sr-only">{t("open")}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {card.rejected.map((r) => (
                      <tr key={r.criterionId}>
                        <td className="whitespace-nowrap text-xs font-medium">
                          {r.criterionId}
                        </td>
                        <td>{r.reason ?? "—"}</td>
                        <td className="text-right">
                          <ButtonLink
                            href={`${base}/criteria/${r.criterionId}`}
                            size="sm"
                            variant="secondary"
                          >
                            {t("open")}
                          </ButtonLink>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}
          {full && (
            <Section
              title={t("dimensionsTitle")}
              description={t("dimensionsIntro")}
              bodyClassName="p-0"
            >
              <ul>
                {mine.map((d) => {
                  const ids = d.criteria
                    .filter((c) => c.status !== "retired")
                    .map((c) => c.id);
                  const n = ids.filter((id) => answeredIds.has(id)).length;
                  return (
                    <ProgressRow
                      key={d.code}
                      code={d.code}
                      name={d.name}
                      value={n}
                      total={ids.length}
                      label={t("ofTotal", { n, total: ids.length })}
                    />
                  );
                })}
              </ul>
            </Section>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Section
            title={t("nextTitle")}
            description={t("nextIntro")}
            bodyClassName="p-0"
          >
            {next.length ? (
              <ul className="py-1.5">
                {next.map((c) => (
                  <LinkRow
                    key={c.id}
                    icon={drafts.has(c.id) ? PenLine : FileText}
                    title={`${c.id} · ${criterionName(c)}`}
                    detail={
                      drafts.has(c.id) ? t("draftSaved") : tc("notStarted")
                    }
                    href={`${base}/criteria/${c.id}`}
                  />
                ))}
              </ul>
            ) : (
              <p className="px-4 py-4 text-sm text-muted">{t("allDone")}</p>
            )}
          </Section>
          {full?.permissions.includes("workbook.generate") && (
            <Callout tone="info" icon={Info} title={t("offlineTitle")}>
              {t("offlineBody")}
            </Callout>
          )}
        </div>
      </div>
    </>
  );
}

/** Overview · executive director: the quality of the payment ecosystem, in plain language. */
export function ExecutiveHome({ card }: { card: Card<"executive"> }) {
  const t = useTranslations("home");
  const locale = useLocale();
  const summary = useCall("getSummary", { params: { id: card.assessmentId } });
  const base = `/assessments/${card.assessmentId}`;
  const s = summary.data;
  const closed = s?.assessment.status === "closed";
  return (
    <>
      <PageHeader
        title={t("execTitle")}
        description={[
          card.title,
          closed ? t("closedStatus") : null,
          card.official ? t("officialResults") : t("unofficialResults"),
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <>
            <ButtonLink
              href={`${base}/summary`}
              variant="secondary"
              icon={FileText}
            >
              {t("execSummary")}
            </ButtonLink>
            <ButtonLink href={`${base}/results`} icon={ArrowUpRight}>
              {t("openResults")}
            </ButtonLink>
          </>
        }
      />
      {summary.error && (
        <ErrorBox error={summary.error} onRetry={summary.reload} />
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Section
          title={t("profileTitle")}
          description={t("profileIntro")}
          action={
            card.official ? (
              <Badge tone="success">{t("official")}</Badge>
            ) : (
              <Badge tone="amber">{t("unofficial")}</Badge>
            )
          }
          bodyClassName="p-0"
        >
          <ul>
            {(s?.profile ?? []).map((row) => (
              <li
                key={row.dimensionCode}
                className="flex items-center gap-4 border-b border-line px-4 py-2.5 last:border-0"
              >
                <span className="w-12 shrink-0 font-mono text-xs text-muted">
                  {row.dimensionCode}
                </span>
                <span className="min-w-0 flex-1 text-sm leading-5 text-ink">
                  {row.name}
                </span>
                <LevelBadge level={row.level} label={row.label} />
              </li>
            ))}
          </ul>
        </Section>
        <div className="flex min-w-0 flex-col gap-4">
          <Section
            title={t("compositeTitle")}
            description={t("compositeIntro")}
          >
            {s?.composite?.score ? (
              <div className="flex flex-col gap-2">
                <p className="flex items-center gap-3">
                  <span className="text-5xl font-semibold leading-none tracking-tight text-ink">
                    {formatDecimal(s.composite.score, locale, 1)}
                  </span>
                  <BandBadge band={s.composite.band} />
                </p>
                <p className="text-xs leading-4 text-muted">
                  {t("compositeRated", {
                    rated: s.composite.coverage.rated,
                    total: s.composite.coverage.total,
                  })}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted">{t("noComposite")}</p>
            )}
          </Section>
          <Section title={t("gapsTitle")} description={t("gapsIntro")}>
            <ol className="flex flex-col divide-y divide-line">
              {card.topGaps.map((g) => (
                <li
                  key={g.rank}
                  className="flex gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded bg-iqas-amber text-xs font-medium text-iqas-deep">
                    {g.rank}
                  </span>
                  <span className="text-sm leading-5 text-ink">
                    {g.plainText}
                  </span>
                </li>
              ))}
            </ol>
          </Section>
          {s && (
            <Callout tone="info">
              {t("generated", { label: s.officialLabel })}
            </Callout>
          )}
        </div>
      </div>
    </>
  );
}

/** Overview · IT administrator: "Workspace health". */
export function AdminHome({
  card,
  library,
}: {
  card: Card<"admin">;
  library?: Card<"library">;
}) {
  const t = useTranslations("home");
  const locale = useLocale();
  const { me, can } = useSession();
  const audit = useCall(
    "listAudit",
    can("audit.read") ? { query: { limit: 60 } } : null,
  );
  // Administration activity: changes and refusals, not every sign-in.
  const adminItems = (audit.data?.items ?? [])
    .filter(
      (e) =>
        !(
          /^(auth\.)?login$|^auth\.login$/.test(e.action) && e.outcome === "ok"
        ),
    )
    .slice(0, 5);
  const ai = useCall("getAiStatus", {});
  const settings = useCall("getSettings", can("settings.manage") ? {} : null);
  const versions = useCall(
    "listLibraryVersions",
    can("library.read") ? {} : null,
  );
  const people = card.users.active + card.users.invited + card.users.locked;
  const wanted = settings.data?.defaults.libraryVersion ?? null;
  const usable = (versions.data?.items ?? []).filter(
    (v) => v.status === "published" || v.status === "demo",
  );
  const defaultLibrary =
    versions.data?.items.find((v) => v.isDefault) ??
    null ??
    (wanted
      ? usable.find((v) => `${v.libraryKey}@${v.version}` === wanted)
      : [...usable].sort((a, b) =>
          b.version.localeCompare(a.version, undefined, { numeric: true }),
        )[0]) ??
    null;
  return (
    <>
      <PageHeader
        title={t("adminTitle")}
        description={
          me?.user.institution
            ? t("adminIntro", { name: me.user.institution.name })
            : undefined
        }
        actions={
          <>
            {can("audit.read") && (
              <ButtonLink href="/audit" variant="secondary" icon={ShieldCheck}>
                {t("auditLog")}
              </ButtonLink>
            )}
            {can("users.manage") && (
              <ButtonLink href="/people" icon={UserPlus}>
                {t("invitePeople")}
              </ButtonLink>
            )}
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <StatTile
          icon={Users}
          label={t("people")}
          value={people}
          hint={t("peopleHint", card.users)}
        />
        <StatTile
          icon={LogIn}
          label={t("signedIn")}
          value={t("ofTotal", {
            n: card.activeSessions,
            total: card.maxConcurrentUsers,
          })}
          hint={t("signedInHint")}
        />
        <StatTile
          icon={Sparkles}
          label={t("aiReading")}
          value={card.ai.enabled ? t("on") : t("off")}
          hint={t("aiHint")}
        />
        <StatTile
          icon={BookOpen}
          label={t("libraryVersions")}
          value={versions.data?.items.length ?? library?.versions ?? "—"}
          hint={
            defaultLibrary
              ? t("defaultIs", {
                  name: `${defaultLibrary.libraryKey} ${defaultLibrary.version}`,
                })
              : undefined
          }
        />
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        {can("audit.read") && (
          <Section
            title={t("adminActivity")}
            description={t("adminActivityIntro")}
            action={
              <ButtonLink href="/audit" size="sm" variant="secondary">
                {t("openAudit")}
              </ButtonLink>
            }
          >
            {audit.data ? (
              <ActivityList items={adminItems} empty={t("activityNone")} />
            ) : (
              <p className="text-sm text-muted">…</p>
            )}
          </Section>
        )}
        <div className="flex min-w-0 flex-col gap-4">
          <Section title={t("libraryTitle")}>
            <div className="flex flex-col gap-2">
              <Fact
                label={t("defaultLibrary")}
                value={
                  defaultLibrary
                    ? `${defaultLibrary.libraryKey} ${defaultLibrary.version}${defaultLibrary.status === "demo" ? " (DEMO)" : ""}`
                    : (library?.defaultLibrary ?? "—")
                }
              />
              {library?.lastReloadAt && (
                <Fact
                  label={t("lastReload")}
                  value={formatDateTime(library.lastReloadAt, locale)}
                />
              )}
            </div>
          </Section>
          <Section
            title={t("aiTitle")}
            action={
              ai.data ? (
                <Badge
                  tone={
                    ai.data.enabled &&
                    ai.data.runtimeReachable &&
                    ai.data.modelPresent
                      ? "success"
                      : "neutral"
                  }
                >
                  {ai.data.enabled
                    ? ai.data.runtimeReachable && ai.data.modelPresent
                      ? t("ready")
                      : t("notReady")
                    : t("off")}
                </Badge>
              ) : undefined
            }
          >
            <div className="flex flex-col gap-2">
              <Fact
                label={t("model")}
                value={
                  <span className="font-mono text-xs">
                    {ai.data?.model ?? "—"}
                  </span>
                }
              />
              <Fact
                label={t("runtime")}
                value={
                  ai.data
                    ? ai.data.runtimeReachable
                      ? t("reachable")
                      : t("unreachable")
                    : "—"
                }
              />
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}

/** One card per role (Figma "Overview · cards for other roles"). */
export function RoleCard({
  card,
}: {
  card: Exclude<DashboardCard, Card<"admin"> | Card<"library">>;
}) {
  const t = useTranslations("home");
  const ts = useTranslations("status");
  const roles = useTranslations("roles");
  const locale = useLocale();
  const base = `/assessments/${card.assessmentId}`;
  const role =
    card.kind === "lead"
      ? "assessment_lead"
      : card.kind === "owner"
        ? "criterion_owner"
        : card.kind === "reviewer"
          ? "quality_reviewer"
          : card.kind === "authority"
            ? "review_authority"
            : card.kind;
  const tone =
    card.kind === "reviewer" || card.kind === "supervisor"
      ? "violet"
      : card.kind === "authority"
        ? "amber"
        : card.kind === "lead"
          ? "primary"
          : "neutral";
  let facts: [string, string][] = [];
  let action: [string, string] = [t("open"), base];
  switch (card.kind) {
    case "lead":
      facts = [
        [
          t("answered"),
          t("ofTotal", {
            n: card.progressByDimension.reduce((n, d) => n + d.answered, 0),
            total: card.progressByDimension.reduce((n, d) => n + d.total, 0),
          }),
        ],
        [t("waitingReview"), String(card.review.submitted)],
      ];
      action = [t("openAssessment"), base];
      break;
    case "owner":
      facts = [
        [t("assigned"), String(card.assigned)],
        [t("answered"), String(card.answered)],
        [t("returnedToYou"), String(card.rejected.length)],
      ];
      action = [t("continue"), `${base}/criteria`];
      break;
    case "reviewer":
      facts = [
        [t("waitingDecision"), t("entries", { count: card.queueSize })],
        [t("makerChecker"), t("makerCheckerBody")],
      ];
      action = [t("openQueue"), `${base}/review`];
      break;
    case "authority":
      facts = [
        [t("readyToValidate"), card.readyToValidate ? t("yes") : t("notYet")],
        [
          t("approvedEntries"),
          t("ofTotal", { n: card.approved, total: card.total }),
        ],
      ];
      action = [t("openValidation"), `${base}/validation`];
      break;
    case "supervisor": {
      const lowest = [...card.profile]
        .filter((p) => p.level !== null)
        .sort((a, b) => Number(a.level) - Number(b.level))[0];
      const mix = Object.values(card.evidenceClassMix).reduce(
        (n, v) => n + v,
        0,
      );
      facts = [
        [
          t("composite"),
          card.composite?.score
            ? `${formatDecimal(card.composite.score, locale, 1)}${card.composite.band ? ` · ${card.composite.band}` : ""}`
            : "—",
        ],
        [
          t("lowest"),
          lowest
            ? `${lowest.dimensionCode} · ${t("level", { level: formatDecimal(lowest.level, locale, 1) })}`
            : "—",
        ],
        [t("evidenceMix"), mix ? t("evidenceCount", { count: mix }) : "—"],
      ];
      action = [t("openResults"), `${base}/results`];
      break;
    }
    case "participant":
      facts = [
        [t("evidenceUploaded"), t("items", { count: card.evidenceUploaded })],
        [
          t("composite"),
          card.composite?.score
            ? formatDecimal(card.composite.score, locale, 1)
            : t("noCompositeSelf"),
        ],
      ];
      action = [t("uploadEvidence"), `${base}/evidence`];
      break;
    case "executive":
      facts = card.topGaps.map((g) => [
        t("gap", { rank: g.rank }),
        g.plainText,
      ]);
      action = [t("openResults"), `${base}/results`];
      break;
  }
  return (
    <Section
      title={roles(role)}
      description={`${card.title} · ${ts(card.status).toLowerCase()}`}
      action={<Badge tone={tone}>{t(`short.${card.kind}`)}</Badge>}
    >
      <div className="flex flex-col gap-2">
        {facts.map(([label, value]) => (
          <Fact key={label} label={label} value={value} />
        ))}
        <div className="pt-1">
          <ButtonLink href={action[1]} size="sm" variant="secondary">
            {action[0]}
          </ButtonLink>
        </div>
      </div>
    </Section>
  );
}

export function LibraryCard({ card }: { card: Card<"library"> }) {
  const t = useTranslations("home");
  const roles = useTranslations("roles");
  const locale = useLocale();
  return (
    <Section
      title={roles("library_admin")}
      action={<StatusBadge status="active" />}
    >
      <div className="flex flex-col gap-2">
        <Fact label={t("libraryVersions")} value={String(card.versions)} />
        <Fact label={t("defaultLibrary")} value={card.defaultLibrary ?? "—"} />
        <Fact
          label={t("lastReload")}
          value={
            card.lastReloadAt ? formatDateTime(card.lastReloadAt, locale) : "—"
          }
        />
        <div className="pt-1">
          <ButtonLink href="/library" size="sm" variant="secondary">
            {t("openLibrary")}
          </ButtonLink>
        </div>
      </div>
    </Section>
  );
}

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
