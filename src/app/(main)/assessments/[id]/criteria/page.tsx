"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, ChevronUp, Download, Search, Target, Upload } from "lucide-react";
import { ButtonLink, EmptyState, Input, PageHeader, Pagination, SegmentedTabs, Select } from "@/components/ui";
import { StatusBadge } from "@/components/common";
import { criterionName, useAssessment } from "@/lib/assessment-context";
import { formatDecimal } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useCall } from "@/lib/use-api";
import { ClipboardList } from "lucide-react";

type Filter = "all" | "mine" | "returned" | "todo" | "focus";
const PAGE = 10;

/** Criteria (Figma "Criteria"): every criterion with its dimension, owner, status, level and evidence, filtered and paged. */
export default function CriteriaPage() {
  const t = useTranslations("criteria");
  const tc = useTranslations("pager");
  const locale = useLocale();
  const { me } = useSession();
  const { assessment, library, responses, evidence, result: score, can } = useAssessment();
  const members = useCall("listMembers", { params: { id: assessment.id } });
  const membership = me?.memberships.find((m) => m.assessmentId === assessment.id && m.dimensionCodes?.length);
  const mine = membership?.dimensionCodes ?? null;
  const focus = assessment.interimFocus;
  const [filter, setFilter] = useState<Filter>(focus ? "focus" : mine ? "mine" : "all");
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState("");
  const [desc, setDesc] = useState(false);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [filter, query, domain, desc]);

  const byId = useMemo(() => new Map(responses.map((r) => [r.criterionId, r])), [responses]);
  const evidenceCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of evidence) if (e.status === "active") m.set(e.criterionId, (m.get(e.criterionId) ?? 0) + 1);
    return m;
  }, [evidence]);
  const owners = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const d of library.dimensions) {
      m.set(
        d.code,
        (members.data?.items ?? []).filter((x) => x.role === "criterion_owner" && (!x.dimensionCodes || x.dimensionCodes.includes(d.code))).map((x) => x.name),
      );
    }
    return m;
  }, [members.data, library.dimensions]);
  const rows = useMemo(
    () =>
      library.dimensions.flatMap((d) =>
        d.criteria
          .filter((c) => c.status !== "retired")
          .map((c) => ({ c, d, status: byId.get(c.id)?.status ?? ("unanswered" as const), level: score?.criteria[c.id]?.finalLevel ?? null, n: evidenceCount.get(c.id) ?? 0 })),
      ),
    [library.dimensions, byId, score, evidenceCount],
  );
  const counts: Record<Filter, number> = {
    all: rows.length,
    mine: rows.filter((r) => mine?.includes(r.d.code)).length,
    returned: rows.filter((r) => r.status === "rejected").length,
    todo: rows.filter((r) => r.status === "unanswered").length,
    focus: rows.filter((r) => focus?.criterionIds.includes(r.c.id)).length,
  };
  const options: Filter[] = [...(focus ? (["focus"] as const) : []), "all", ...(mine ? (["mine"] as const) : []), "returned", "todo"];
  const label = (f: Filter) => `${t(`filter.${f}`)} · ${counts[f]}`;
  const q = query.trim().toLowerCase();
  const shown = rows
    .filter((r) => {
      if (filter === "mine" && !mine?.includes(r.d.code)) return false;
      if (filter === "focus" && !focus?.criterionIds.includes(r.c.id)) return false;
      if (filter === "returned" && r.status !== "rejected") return false;
      if (filter === "todo" && r.status !== "unanswered") return false;
      if (domain && r.d.domain !== domain) return false;
      return !q || r.c.id.toLowerCase().includes(q) || criterionName(r.c).toLowerCase().includes(q);
    })
    .sort((x, y) => (desc ? -1 : 1) * x.c.id.localeCompare(y.c.id, undefined, { numeric: true }));
  const pageRows = shown.slice((page - 1) * PAGE, page * PAGE);
  const href = (id: string) => `/assessments/${assessment.id}/criteria/${id}`;
  const levelText = (level: string | null) => (level === null ? "—" : formatDecimal(level, locale, 0));
  const ownerText = (code: string) => {
    const names = owners.get(code) ?? [];
    return names.length === 0 ? "—" : names.length === 1 ? names[0] : `${names[0]} +${names.length - 1}`;
  };
  const dimensionCount = library.dimensions.filter((d) => d.criteria.some((c) => c.status !== "retired")).length;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={assessment.title}
        description={t("intro", {
          count: rows.length,
          dimensions: dimensionCount,
          library: `${assessment.libraryVersion.key} ${assessment.libraryVersion.version}${library.status === "demo" ? " (DEMO)" : ""}`,
        })}
        actions={
          <>
            {can("workbook.generate") && (
              <ButtonLink href={`/assessments/${assessment.id}/files`} variant="secondary" icon={Download}>
                {t("offline")}
              </ButtonLink>
            )}
            {can("import.run") && (
              <ButtonLink href={`/assessments/${assessment.id}/files#import`} icon={Upload}>
                {t("import")}
              </ButtonLink>
            )}
          </>
        }
      />
      <div className="max-w-full overflow-x-auto">
        <SegmentedTabs options={options.map(label)} value={label(filter)} onChange={(v) => setFilter(options.find((o) => label(o) === v)!)} label={t("filterLabel")} />
      </div>
      <section className="overflow-hidden rounded-[var(--radius-control)] border border-line bg-white">
        <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
          <Input compact icon={Search} aria-label={t("search")} placeholder={t("searchPlaceholder")} value={query} onChange={(e) => setQuery(e.target.value)} className="sm:w-[260px]" />
          <Select compact aria-label={t("domain")} value={domain} onChange={(e) => setDomain(e.target.value)} className="sm:w-[180px]">
            <option value="">{t("allDomains")}</option>
            {[...library.domains]
              .sort((a, b) => a.order - b.order)
              .map((d) => (
                <option key={d.code} value={d.code}>
                  {d.abbr || d.code} · {d.name}
                </option>
              ))}
          </Select>
        </div>
        {shown.length === 0 ? (
          <div className="p-3 pt-0">
            <EmptyState icon={ClipboardList} title={filter === "mine" && counts.mine === 0 ? t("nothingAssigned") : t("noMatch")} body={filter === "mine" && counts.mine === 0 ? t("nothingAssignedBody") : t("noMatchBody")} />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto sm:block" tabIndex={0}>
              <table className="qt min-w-[860px]">
                <thead>
                  <tr>
                    <th aria-sort={desc ? "descending" : "ascending"}>
                      <button type="button" onClick={() => setDesc((v) => !v)} className="inline-flex items-center gap-1 text-ink">
                        {t("criterion")} {desc ? <ChevronDown size={14} aria-hidden /> : <ChevronUp size={14} aria-hidden />}
                      </button>
                    </th>
                    <th>{t("title")}</th>
                    <th>{t("dimension")}</th>
                    <th>{t("owner")}</th>
                    <th>{t("status")}</th>
                    <th>{t("level")}</th>
                    <th>{t("evidence")}</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map(({ c, d, status, level, n }) => (
                    <tr key={c.id} className="hover:bg-[#fafbfc]">
                      <td className="whitespace-nowrap font-mono text-xs font-medium">
                        <Link href={href(c.id)} className="hover:underline">
                          {c.id}
                        </Link>
                      </td>
                      <td className="max-w-[340px]">
                        <Link href={href(c.id)} className="block truncate hover:text-primary">
                          {criterionName(c)}
                          {focus?.criterionIds.includes(c.id) && <Target size={12} className="ml-1 inline text-primary" aria-label={t("inFocus")} />}
                        </Link>
                      </td>
                      <td>{d.code}</td>
                      <td className="whitespace-nowrap">{ownerText(d.code)}</td>
                      <td>
                        <StatusBadge status={status} />
                      </td>
                      <td className="tabular-nums">{levelText(level)}</td>
                      <td className="tabular-nums">{n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="border-t border-line sm:hidden">
              {pageRows.map(({ c, status, level, n }) => (
                <li key={c.id} className="border-b border-line last:border-0">
                  <Link href={href(c.id)} className="flex items-start gap-3 px-4 py-3">
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm leading-5 text-ink">
                        {c.id} · {criterionName(c)}
                      </span>
                      <span className="text-xs text-muted">
                        {status === "unanswered" ? t("notStarted") : level === null ? t("noLevel") : t("levelEvidence", { level: levelText(level), count: n })}
                      </span>
                    </span>
                    <StatusBadge status={status} />
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination
              page={page}
              pageSize={PAGE}
              total={shown.length}
              onPage={setPage}
              labels={{ previous: tc("previous"), next: tc("next"), range: (from, to, total) => tc("range", { from, to, total }), page: (n) => tc("page", { n }) }}
            />
          </>
        )}
      </section>
    </div>
  );
}
