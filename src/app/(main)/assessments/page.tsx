"use client";
import { ErrorBox, PageSkeleton, StatusBadge } from "@/components/common";
import {
  Badge,
  ButtonLink,
  EmptyState,
  Input,
  PageHeader,
  Pagination,
  Section,
  Select,
  StatTile,
} from "@/components/ui";
import { fileUrl } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useShellSample } from "@/lib/shell";
import { useCall } from "@/lib/use-api";
import {
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Download,
  PenLine,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useState } from "react";

const PAGE = 10;

/** Assessments (Figma "Assessments"): every cycle the caller can see, with its pinned library, status and their role. */
export default function AssessmentsPage() {
  const t = useTranslations("assessments");
  const tl = useTranslations("list");
  const tp = useTranslations("pager");
  const roles = useTranslations("roles");
  const ts = useTranslations("status");
  const short = useTranslations("home");
  const locale = useLocale();
  const { me, can } = useSession();
  const { data, error, loading, reload } = useCall("listAssessments", {
    query: { limit: 200 },
  });
  const versions = useCall(
    "listLibraryVersions",
    can("library.read") ? {} : null,
  );
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [query, status]);
  const items = data?.items ?? [];
  useShellSample(items.some((a) => a.libraryVersion.status === "demo"));
  const blank = [...(versions.data?.items ?? [])]
    .filter((v) => v.status === "published" || v.status === "demo")
    .sort((a, b) => (a.loadedAt < b.loadedAt ? 1 : -1))[0];
  const count = (s: string) => items.filter((a) => a.status === s).length;
  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (a) =>
      (!status || a.status === status) &&
      (!q ||
        `${a.title} ${a.cycleLabel ?? ""} ${a.participantInstitution?.name ?? ""}`
          .toLowerCase()
          .includes(q)),
  );
  const pageRows = shown.slice((page - 1) * PAGE, page * PAGE);
  const role = (r: string) =>
    r === "assessment_lead"
      ? short("short.lead")
      : r === "criterion_owner"
        ? short("short.owner")
        : roles(r);
  const kind = (a: (typeof items)[number]) =>
    `${a.kind === "interim" ? tl("interim") : tl("full")} · ${a.mode === "self_assessment" ? tl("self") : a.scope === "participant" ? tl("participant") : tl("assessment")}`;
  const actions = (
    <>
      {blank && (
        <a
          href={fileUrl("getBlankWorkbook", { params: { id: blank.id } })}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-white px-4 text-sm text-ink shadow-[var(--shadow-press)] hover:bg-subtle"
        >
          <Download size={16} aria-hidden /> {tl("blank")}
        </a>
      )}
      {me?.user.canLead && (
        <ButtonLink href="/assessments/new" icon={Plus}>
          {t("new")}
        </ButtonLink>
      )}
    </>
  );
  if (loading && !data)
    return <PageSkeleton side={false} label={tl("loading")} />;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t("title")}
        description={tl("intro")}
        actions={actions}
      />
      <ErrorBox error={error} onRetry={reload} />
      {data && items.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          heading="h2"
          title={t("empty")}
          body={me?.user.canLead ? tl("noneLead") : tl("none")}
          action={
            me?.user.canLead ? (
              <ButtonLink href="/assessments/new" icon={Plus}>
                {t("new")}
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
            <StatTile
              icon={ClipboardCheck}
              label={tl("inProgress")}
              value={count("in_progress") + count("suspended")}
              hint={tl("inProgressHint")}
            />
            <StatTile
              icon={ShieldCheck}
              label={tl("inReview")}
              value={count("in_review") + count("validated")}
              hint={tl("inReviewHint")}
            />
            <StatTile
              icon={CheckCircle2}
              label={tl("closed")}
              value={count("closed")}
              hint={tl("closedHint")}
            />
            <StatTile
              icon={PenLine}
              label={tl("drafts")}
              value={count("draft")}
              hint={tl("draftsHint")}
            />
          </div>
          <Section
            title={tl("all")}
            description={tl("allIntro")}
            bodyClassName="p-0"
          >
            <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
              <Input
                compact
                icon={Search}
                aria-label={tl("search")}
                placeholder={tl("search")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="sm:w-[240px]"
              />
              <Select
                compact
                aria-label={t("status")}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="sm:w-[170px]"
              >
                <option value="">{tl("allStatuses")}</option>
                {[
                  "draft",
                  "in_progress",
                  "suspended",
                  "in_review",
                  "validated",
                  "closed",
                ].map((s) => (
                  <option key={s} value={s}>
                    {ts(s)}
                  </option>
                ))}
              </Select>
            </div>
            {shown.length === 0 ? (
              <p className="border-t border-line px-4 py-6 text-sm text-muted">
                {tl("noMatch")}
              </p>
            ) : (
              <>
                <div className="overflow-x-auto" tabIndex={0}>
                  <table className="qt stack-mobile min-w-[880px]">
                    <thead>
                      <tr>
                        <th>{t("titleField")}</th>
                        <th>{t("cycleLabel")}</th>
                        <th>{tl("kindMode")}</th>
                        <th>{t("status")}</th>
                        <th>{t("library")}</th>
                        <th>{tl("dates")}</th>
                        <th>{tl("yourRole")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((a) => (
                        <tr key={a.id} className="hover:bg-[#fafbfc]">
                          <td
                            data-label={t("titleField")}
                            className="max-w-[300px]"
                          >
                            <Link
                              href={`/assessments/${a.id}`}
                              className="block truncate text-ink hover:text-primary hover:underline"
                            >
                              {a.title}
                            </Link>
                          </td>
                          <td
                            data-label={t("cycleLabel")}
                            className="whitespace-nowrap"
                          >
                            {a.cycleLabel ?? "—"}
                          </td>
                          <td
                            data-label={tl("kindMode")}
                            className="max-w-[180px] truncate"
                          >
                            {kind(a)}
                          </td>
                          <td data-label={t("status")}>
                            {a.status === "closed" && a.official ? (
                              <Badge tone="success">
                                {ts("closed")} · {tl("official")}
                              </Badge>
                            ) : (
                              <StatusBadge status={a.status} />
                            )}
                          </td>
                          <td
                            data-label={t("library")}
                            className="whitespace-nowrap font-mono text-xs font-medium"
                          >
                            {a.libraryVersion.key} {a.libraryVersion.version}
                          </td>
                          <td
                            data-label={tl("dates")}
                            className="whitespace-nowrap text-sm"
                          >
                            {a.startDate
                              ? `${formatDate(a.startDate, locale)} – ${formatDate(a.endDate, locale)}`
                              : "—"}
                          </td>
                          <td
                            data-label={tl("yourRole")}
                            className="whitespace-nowrap"
                          >
                            {a.myRoles.map(role).join(", ") || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  page={page}
                  pageSize={PAGE}
                  total={shown.length}
                  onPage={setPage}
                  labels={{
                    previous: tp("previous"),
                    next: tp("next"),
                    range: (from, to, total) =>
                      tp("range", { from, to, total }),
                    page: (n) => tp("page", { n }),
                  }}
                />
              </>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
