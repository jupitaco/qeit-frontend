"use client";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, CircleAlert } from "lucide-react";
import type { DomainResult } from "@/lib/types";
import { formatScore } from "@/lib/format";

/** The composite and the rating profile always appear together (FR-QEIT-25). */
export function CompositeAndProfile({ composite, band, domains, official }: { composite: number | null; band: string | null; domains: DomainResult[]; official: boolean }) {
  const t = useTranslations("results");
  const tApp = useTranslations("app");
  const levels = useTranslations("levels");
  const locale = useLocale();
  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <div className="flex flex-col justify-between rounded-[var(--radius-control)] bg-primary p-5 text-white">
        <div>
          <p className="text-sm text-white/75">{t("composite")}</p>
          <p className="mt-2 font-display text-6xl font-semibold tabular-nums">{composite ?? "—"}</p>
          {band && <p className="mt-1 text-sm font-medium tracking-[0.12em] text-iqas-amber">{band}</p>}
        </div>
        <p className="mt-4 text-sm leading-5 text-white/75">{t("compositeQuestion")}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-white/85">
          {official ? <BadgeCheck size={14} aria-hidden /> : <CircleAlert size={14} aria-hidden />}
          {official ? tApp("official") : tApp("unofficial")}
        </p>
      </div>
      <div className="rounded-[var(--radius-control)] border border-line bg-white p-4">
        <h2 className="text-base font-medium">{t("profile")}</h2>
        <p className="text-sm text-muted">{t("profileQuestion")}</p>
        <table className="mt-3 w-full text-sm">
          <caption className="sr-only">{t("profile")}</caption>
          <tbody>
            {domains.map((domain) => (
              <tr key={domain.index} className="border-t border-line/70">
                <th scope="row" className="py-2 pr-3 text-left font-normal">
                  <span className="font-medium">{domain.short}</span> · {domain.name}
                </th>
                <td className="w-40 py-2 pr-3">
                  {domain.level === null ? (
                    <span className="text-muted">{t("notRated")}</span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <span aria-hidden className="h-1.5 w-20 overflow-hidden rounded-full bg-[#e8eaf0]">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${domain.score ?? 0}%` }} />
                      </span>
                      <span className="text-xs text-muted">{levels(String(Math.max(1, Math.floor(domain.level))))}</span>
                    </span>
                  )}
                </td>
                <td className="w-14 py-2 text-right tabular-nums">{formatScore(domain.score === null ? null : Math.round(domain.score), locale)}</td>
                <td className="hidden w-28 py-2 text-right text-xs text-muted sm:table-cell">{t("rated", { rated: domain.rated, total: domain.dimensions })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
