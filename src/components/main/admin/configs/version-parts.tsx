"use client";

import Button from "@/components/ui/button";
import { ErrorBox, ReloadButton } from "@/components/ui/empty-uis";
import {
  Notice,
  PageHeader,
  Section,
  SegmentedTabs,
} from "@/components/ui/screens-uis";
import Skeleton from "@/components/ui/skeleton/skeleton";
import { StatusBadge } from "@/components/ui/table-component/table-pills";
import { useAuthContext } from "@/context/auth-context";
import { TABS } from "@/mock";
import {
  getLibraryVersionById,
  getLibraryVersionDimensionByCode,
} from "@/services/api/admin.client.api";
import { FrameworkVersionType } from "@/types/admin";
import { formatDate } from "@/utils/helpers";
import { useQuery } from "@tanstack/react-query";
import { Bot, Eye, KeyRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

type ToggleDeetsType = {
  id: string | null;
  code: string | null;
} | null;

export const ConfigHeader = ({ activeTab }: { activeTab: string }) => {
  const t = useTranslations("library");
  const tShell = useTranslations("shell");
  const tApp = useTranslations("app");
  const { can } = useAuthContext();

  const manage = can("library.manage");

  const tabs = TABS.filter((k) => k.value !== "check").map((k) => ({
    label: t(`tabs.${k.label}`),
    value: k.value,
  }));

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("intro")}
        actions={
          <>
            {can("api_clients.manage") && (
              <Button href="/api-clients" variant="secondary" icon={KeyRound}>
                {tShell("crumbs.api-clients")}
              </Button>
            )}
            {can("settings.manage") && (
              <Button href="/ai" variant="secondary" icon={Bot}>
                {tShell("crumbs.ai")}
              </Button>
            )}
            {manage && <ReloadButton />}
          </>
        }
      />

      <SegmentedTabs
        options={tabs}
        basePath="/configurations"
        activeTab={activeTab}
      />
    </>
  );
};

export function RenderVersions({
  versions,
}: {
  versions: FrameworkVersionType[];
}) {
  const t = useTranslations("library");
  const locale = useLocale();

  const [toggleDeets, setToggleDeets] = useState<ToggleDeetsType>(null);

  const handleToggleDeets = (id: string | null, code: string | null) => {
    setToggleDeets((prev) =>
      prev?.id === id && prev?.code === code ? null : { id, code },
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <h2>{t("versions")}</h2>
      <Section title={t("versions")}>
        <ul className="flex flex-col divide-y divide-line/70">
          {(versions ?? []).map((v) => (
            <li
              key={v.id}
              className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-start"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="inline-flex gap-2 items-center">
                  <p className="font-medium">
                    {v.frameworkName} {v.version}
                  </p>
                  {v.isDefault && (
                    <StatusBadge status="default" value={t("default")} />
                  )}
                  <StatusBadge
                    value={t(`status.${v.status}`)}
                    status={v.status}
                  />
                  {v.label && <span className="text-muted">· {v.label}</span>}
                </div>

                <p className="text-xs text-muted">
                  {t("counts", {
                    dimensions: v.dimensionCount,
                    criteria: v.criterionCount,
                  })}{" "}
                  · {t("loaded", { date: formatDate(v.loadedAt) })} ·{" "}
                  {t("questionVersion", { version: v.questionVersion })}
                </p>
                <p className="break-all font-mono text-xs text-muted">
                  {v.contentHash}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  icon={Eye}
                  onClick={() => {
                    handleToggleDeets(v.id, null);
                  }}
                >
                  {t("open")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {toggleDeets?.id && (
        <VersionDeets
          versionsId={toggleDeets.id}
          toggleDeets={toggleDeets}
          action={handleToggleDeets}
        />
      )}

      {toggleDeets?.id && toggleDeets?.code && (
        <VersionDimensionDeets
          versionsId={toggleDeets.id}
          code={toggleDeets.code}
        />
      )}
    </div>
  );
}

export function VersionDeets({
  versionsId,
  toggleDeets,
  action,
}: {
  versionsId: string;
  toggleDeets: ToggleDeetsType;
  action: (id: string | null, code: string | null) => void;
}) {
  const t = useTranslations("library");
  const locale = useLocale();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["library-version-deets", { id: versionsId, lang: locale }],
    queryFn: () => getLibraryVersionById(versionsId, locale),

    enabled: !!versionsId,
  });

  if (isLoading) {
    return <VersionDeetsSkeleton />;
  }

  if (!data) {
    return (
      <ErrorBox
        message={t("errorLoadingVersionDetails")}
        onRetry={() => refetch()}
      />
    );
  }

  const detail = data;

  return (
    <Section
      title={`${detail.slice.framework.name} ${detail.slice.version}`}
      description={t("edition", {
        edition: detail.slice.framework.edition,
      })}
    >
      {detail.slice.translationFallbacks > 0 && (
        <Notice tone="warn">
          {t("fallbacks", {
            count: detail.slice.translationFallbacks,
          })}
        </Notice>
      )}

      <p className="mt-2 text-sm">
        <span className="text-muted">{t("levels")}:</span>{" "}
        {detail.slice.levels.map((l) => `${l.level} ${l.label}`).join(" · ")}
      </p>
      <div className="mt-3 flex flex-col gap-3">
        {detail.slice.domains.map((d) => (
          <div key={d.code}>
            <p className="text-sm font-medium">
              {d.code} {d.name}
            </p>
            <p className="text-xs text-muted">{d.question}</p>
            <ul className="mt-1 flex flex-wrap gap-1">
              {detail.slice.dimensions
                .filter((x) => x.domain === d.code)
                .map((x) => (
                  <li key={x.code}>
                    <Button
                      size="sm"
                      variant={
                        toggleDeets?.code === x.code ? "primary" : "ghost"
                      }
                      onClick={() => action(versionsId, x.code)}
                    >
                      {x.code} {x.name}
                    </Button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {detail.slice.gates.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {t("gates")}
          </p>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {detail.slice.gates.map((g) => (
              <li key={g.id}>
                {g.label}{" "}
                <span className="text-muted">
                  · {t("capAt", { level: g.capLevel })} ·{" "}
                  {t(`condition.${g.condition.type}`)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {detail.slice.redFlags.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {t("redFlags")}
          </p>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {detail.slice.redFlags.map((g) => (
              <li key={g.id}>
                {g.label}
                {g.capLevel !== null && (
                  <span className="text-muted">
                    {" "}
                    · {t("capAt", { level: g.capLevel })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

export function VersionDimensionDeets({
  versionsId,
  code,
}: {
  versionsId: string;
  code: string;
}) {
  const t = useTranslations("library");
  const locale = useLocale();

  const { data, isLoading, refetch } = useQuery({
    queryKey: [
      "library-dimensions-deets",
      { id: versionsId, code, lang: locale },
    ],
    queryFn: () => getLibraryVersionDimensionByCode(versionsId, code, locale),

    enabled: !!versionsId && !!code,
  });

  if (isLoading) {
    return <VersionDimensionDeetsSkeleton />;
  }

  if (!data) {
    return (
      <ErrorBox
        message={t("errorLoadingVersionDetails")}
        onRetry={() => refetch()}
      />
    );
  }

  const dimension = data;

  return (
    <Section
      title={`${dimension.code} ${dimension.name}`}
      description={dimension.definition}
    >
      <p className="text-sm">
        <span className="text-muted">{t("question")}:</span>{" "}
        {dimension.assessmentQuestion}{" "}
        {dimension.questionStatus === "placeholder" && (
          <StatusBadge status="placeholder" value={t("placeholder")} />
        )}
      </p>
      {dimension.principleLabels.length > 0 && (
        <p className="mt-1 text-xs text-muted">
          {t("principles")}: {dimension.principleLabels.join(" · ")}
        </p>
      )}
      <ul className="mt-3 flex flex-col gap-3">
        {dimension.criteria.map((c) => (
          <li key={c.id} className="rounded-lg border border-line p-3 text-sm">
            <p className="font-medium">
              {c.id} {c.title ?? ""}{" "}
              {c.core && <StatusBadge status="primary" value={t("core")} />}
              {c.status !== "active" && <StatusBadge status={c.status} />}
            </p>
            <p className="mt-1 leading-6">{c.text}</p>
            <details className="mt-2">
              <summary className="cursor-pointer text-xs font-medium">
                {t("rubric")}
              </summary>
              <ol className="mt-1 flex flex-col gap-1 text-xs">
                {(["1", "2", "3", "4", "5"] as const).map((l) => (
                  <li key={l}>
                    <span className="font-medium">{l}.</span> {c.rubric[l]}
                  </li>
                ))}
              </ol>
            </details>
            {c.indicators.length > 0 && (
              <p className="mt-2 text-xs text-muted">
                {t("indicators")}:{" "}
                {c.indicators
                  .map((i) => `${i.id} ${i.name} (${i.unit})`)
                  .join(" · ")}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function VersionDeetsSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {/* Section Title & Description */}
      <div className="space-y-1.5">
        <Skeleton className="h-6! w-56!" />
        <Skeleton className="h-4! w-36!" />
      </div>

      {/* Levels line */}
      <Skeleton className="mt-2 h-4! w-3/4!" />

      {/* Domains & Dimension Pills */}
      <div className="mt-3 flex flex-col gap-4">
        {[1, 2, 3].map((domain) => (
          <div key={domain} className="space-y-1.5">
            {/* Domain code + name */}
            <Skeleton className="h-4! w-48!" />
            {/* Domain question */}
            <Skeleton className="h-3! w-2/3!" />
            {/* Dimension buttons */}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Skeleton className="h-8! w-28! rounded-md!" />
              <Skeleton className="h-8! w-36! rounded-md!" />
              <Skeleton className="h-8! w-32! rounded-md!" />
            </div>
          </div>
        ))}
      </div>

      {/* Gates / Red Flags section */}
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3! w-20!" />
        <div className="space-y-1.5 pl-5">
          <Skeleton className="h-4! w-64!" />
          <Skeleton className="h-4! w-52!" />
        </div>
      </div>
    </div>
  );
}

export function VersionDimensionDeetsSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {/* Section Title & Definition */}
      <div className="space-y-1.5">
        <Skeleton className="h-6! w-64!" />
        <Skeleton className="h-4! w-full!" />
        <Skeleton className="h-4! w-5/6!" />
      </div>

      {/* Assessment Question */}
      <Skeleton className="mt-1 h-4! w-4/5!" />

      {/* Principles */}
      <Skeleton className="h-3! w-1/2!" />

      {/* Criteria Cards */}
      <ul className="mt-3 flex flex-col gap-3">
        {[1, 2, 3].map((item) => (
          <li
            key={item}
            className="flex flex-col gap-2 rounded-lg border border-line p-3"
          >
            {/* Criteria ID, Title & Badge */}
            <div className="flex items-center gap-2">
              <Skeleton className="h-4! w-48!" />
              <Skeleton className="h-5! w-14! rounded-full!" />
            </div>

            {/* Criteria body text */}
            <div className="mt-1 space-y-1.5">
              <Skeleton className="h-4! w-full!" />
              <Skeleton className="h-4! w-11/12!" />
            </div>

            {/* Rubric summary toggle */}
            <Skeleton className="mt-1 h-3! w-16!" />

            {/* Indicators */}
            <Skeleton className="mt-1 h-3! w-2/3!" />
          </li>
        ))}
      </ul>
    </div>
  );
}
