"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, ClipboardList, Settings, Users } from "lucide-react";
import { PageHeader, Section, Button, EmptyState } from "@/components/ui";
import { ErrorBox, Loading, StatusBadge } from "@/components/common";
import { CompositeAndProfile } from "@/components/results-parts";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";
import type { Dashboard } from "@/lib/types";

export default function DashboardPage() {
  const t = useTranslations("dashboard");
  const tr = useTranslations("results");
  const ta = useTranslations("assessments");
  const { user, can } = useSession();
  const { data, error, loading, reload } = useApi<Dashboard>("/dashboard");
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data || !user) return null;
  if (user.role === "admin")
    return (
      <>
        <PageHeader title={t("welcome", { name: user.name })} description={t("adminIntro")} />
        <div className="flex flex-wrap gap-3">
          <Link href="/people"><Button icon={Users}>{t("manageUsers")}</Button></Link>
          <Link href="/settings"><Button variant="secondary" icon={Settings}>{t("manageSettings")}</Button></Link>
        </div>
      </>
    );
  const h = data.headline;
  return (
    <>
      <PageHeader title={t("welcome", { name: user.name })} />
      <div className="flex flex-col gap-6">
        <Section title={t("latest")} action={h && <Link href={`/assessments/${h.assessmentId}/results`} className="flex items-center gap-1 text-sm text-primary hover:underline">{t("openResults")} <ArrowRight size={14} /></Link>}>
          {h ? (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted">{h.title}</p>
              <CompositeAndProfile composite={h.composite} band={h.band} domains={h.domains} official={h.official} />
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-sm font-medium">{t("topThree")}</h3>
                  <ol className="flex flex-col gap-2">
                    {h.topThree.filter(Boolean).map((d) => (
                      <li key={d!.code} className="rounded-lg border border-[#f0d9a8] bg-[#fff6e3] px-3 py-2 text-sm">
                        <span className="font-medium">{d!.code} {d!.name}</span>
                        <span className="text-muted"> · {d!.levelName ?? tr("notRated")}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <h3 className="mb-2 text-sm font-medium">{t("plan")}</h3>
                  <ul className="flex flex-col gap-2">
                    {h.plan.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm">
                        <span>{p.id} · {p.dimensionCode} · {tr(`intervention.${p.intervention}` as never)}</span>
                        <span className="text-xs text-muted">{tr(`priorities.${p.priority}` as never)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">{t("noOfficial")}</p>
          )}
        </Section>
        <Section title={t("yourWork")}>
          {data.assessments.length === 0 ? (
            <EmptyState icon={ClipboardList} title={t("nothing")} body={ta("intro")} />
          ) : (
            <ul className="flex flex-col divide-y divide-line/70">
              {data.assessments.map((a) => (
                <li key={a.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <Link href={`/assessments/${a.id}`} className="font-medium text-primary hover:underline">{a.title}</Link>
                    <p className="text-xs text-muted">
                      {a.cycleType === "full" ? ta("full") : ta("interim")} · {ta("library")} {a.libraryVersion}
                      {can("entries.read") && <> · {t("progress", { answered: a.progress.answered, asked: a.progress.asked, approved: a.progress.approved })}</>}
                    </p>
                    {a.myDimensions && a.myDimensions.length > 0 && <p className="text-xs text-muted">{t("myDimensions", { list: a.myDimensions.join(", ") })}</p>}
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
