"use client";
import { useTranslations } from "next-intl";
import { FolderOpen } from "lucide-react";
import { ButtonLink, PageHeader } from "@/components/ui";
import { Consents } from "@/components/consents";
import { useAssessment } from "@/lib/assessment-context";

/** Consents (Figma "Consents"): which institution allowed which use of its evidence, and when. */
export default function ConsentsPage() {
  const t = useTranslations("consents");
  const te = useTranslations("evidenceLib");
  const { assessment } = useAssessment();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t("pageTitle")}
        description={t("intro")}
        actions={
          <ButtonLink href={`/assessments/${assessment.id}/evidence`} variant="secondary" icon={FolderOpen}>
            {te("title")}
          </ButtonLink>
        }
      />
      <Consents assessmentId={assessment.id} isLead={assessment.myRoles.includes("assessment_lead")} />
    </div>
  );
}
