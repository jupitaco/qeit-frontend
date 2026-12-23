"use client";
import { use, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { ErrorBox, PageSkeleton } from "@/components/common";
import { LifecycleDialogs } from "@/components/lifecycle";
import { call, type RouteId } from "@/lib/api";
import { AssessmentContext, type LifecycleDialog } from "@/lib/assessment-context";
import { useShellAssessment } from "@/lib/shell";
import { useCall } from "@/lib/use-api";

const TRANSITION_ROUTE: Record<"start" | "resume", RouteId> = { start: "startAssessment", resume: "resumeAssessment" };

/**
 * Everything an assessment's pages share: the one GET /assessments/:id/full call (C5), the lifecycle dialogs, and the
 * assessment's place in the app shell (its breadcrumb, the Sample data chip, the count of items waiting).
 * Each page draws its own header, as in the Figma screens; the sidebar replaces the old tabs.
 */
export default function AssessmentLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const locale = useLocale() as "en" | "fr" | "pt";
  const full = useCall("getAssessmentFull", { params: { id }, query: { lang: locale } });
  const [dialog, setDialog] = useState<LifecycleDialog | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const data = full.data;
  const can = (p: string) => Boolean(data?.permissions.includes(p));
  useShellAssessment(
    data
      ? {
          id,
          title: data.assessment.title,
          permissions: data.permissions,
          sample: data.library.status === "demo",
          waiting: data.permissions.includes("review.decide") ? data.review.submitted : data.permissions.includes("response.write") ? data.review.rejected : 0,
        }
      : null,
  );
  if (full.loading && !data) return <PageSkeleton />;
  if (full.error) return <ErrorBox error={full.error} onRetry={full.reload} />;
  if (!data) return null;
  const transition = async (tr: "start" | "resume") => {
    setBusy(true);
    setError(null);
    try {
      await call(TRANSITION_ROUTE[tr], { params: { id }, body: {} } as never);
      await full.reload();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <AssessmentContext.Provider
      value={{ ...data, result: data.score?.result ?? null, can, reload: full.reload, lang: locale, act: setDialog, transition, busy }}
    >
      {error && (
        <div className="mb-4">
          <ErrorBox error={error} />
        </div>
      )}
      {children}
      <LifecycleDialogs dialog={dialog} onClose={() => setDialog(null)} />
    </AssessmentContext.Provider>
  );
}
