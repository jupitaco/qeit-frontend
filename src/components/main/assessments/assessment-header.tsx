"use client";

import Button from "@/components/ui/button";
import SelectInput from "@/components/ui/form/select/select-input";
import { PageHeader } from "@/components/ui/screens-uis";
import Search from "@/components/ui/searches/search";
import { useAuthContext } from "@/context/auth-context";
import { usePaginationContext } from "@/context/paginate-context";
import { assessmentStatusData } from "@/mock";
import { Download, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

export const AssessmentHeader = () => {
  const { currentUser } = useAuthContext();
  const t = useTranslations("assessments");
  const tl = useTranslations("list");

  const actions = (
    <>
      {
        <Button
          href="#"
          // href={fileUrl("getBlankWorkbook", { params: { id: blank.id } })}
          // className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-white px-4 text-sm text-ink shadow-[var(--shadow-press)] hover:bg-subtle"
          variant="outline"
          size="sm"
        >
          <Download size={16} aria-hidden /> {tl("blank")}
        </Button>
      }
      {currentUser?.user.canLead && (
        <Button href="/assessments/new" icon={Plus}>
          {t("new")}
        </Button>
      )}
    </>
  );

  return (
    <PageHeader
      title={t("title")}
      description={tl("intro")}
      actions={actions}
    />
  );
};

export const AssessmentFilter = () => {
  const { statusValue, handleStatusUrl } = usePaginationContext();

  return (
    <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
      <Search placeholder="Search assessments" />
      <SelectInput
        name="status"
        placeholder="Select Type"
        value={statusValue || "all"}
        onChange={(value) => handleStatusUrl(value || "")}
        data={assessmentStatusData}
        className="w-full md:w-fit min-w-60"
      />
    </div>
  );
};
