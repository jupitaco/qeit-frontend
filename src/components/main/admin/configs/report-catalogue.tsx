"use client";
import Button from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-uis";
import FormInput from "@/components/ui/form/form-input";
import ModalWrapper from "@/components/ui/modals/modal-wrapper";
import { Section } from "@/components/ui/screens-uis";
import { StatusBadge } from "@/components/ui/table-component/table-pills";
import { useAuthContext } from "@/context/auth-context";
import { useModalContext } from "@/context/modal-context";
import {
  ReportCatalogueFormInput,
  reportCatalogueFormSchema,
} from "@/schemas/auth.schema";
import { ReportCatalogueType } from "@/types/admin";
import { zodResolver } from "@hookform/resolvers/zod";
import { PenLine, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

const REPORT_FORM_ID = "report-catalogue-form";

export const RenderReportCatalogue = ({
  catalogue,
}: {
  catalogue: ReportCatalogueType[];
}) => {
  const t = useTranslations("library");
  const { can } = useAuthContext();
  const { openModal, isOpen } = useModalContext();

  const manage = can("library.manage");

  if (catalogue.length === 0) {
    return (
      <EmptyState title={t("noReports")} body={t("noReportsDescription")} />
    );
  }

  return (
    <Section
      title={t("tabs.catalogue")}
      description={t("catalogueIntro")}
      action={
        <Button
          size="sm"
          variant="secondary"
          icon={Plus}
          onClick={() => openModal(REPORT_FORM_ID)}
        >
          {t("addReport")}
        </Button>

        // manage ? (
        //   <Button
        //     size="sm"
        //     variant="secondary"
        //     icon={Plus}
        //     onClick={() => openModal(REPORT_FORM_ID)}
        //   >
        //     {t("addReport")}
        //   </Button>
        // ) : undefined
      }
    >
      <ul className="flex flex-col divide-y divide-line/70">
        {catalogue.map((r) => (
          <li key={r.id} className="flex items-start gap-2 py-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {r.name}{" "}
                {!r.active && (
                  <StatusBadge status="inactive" value={t("inactive")} />
                )}
              </p>
              {r.description && <p className="text-muted">{r.description}</p>}
              <p className="text-xs text-muted">
                {r.frameworks.join(", ") || "—"} ·{" "}
                {r.dimensionCodes.join(", ") || t("allDimensions")}
              </p>
            </div>
            {manage && (
              <Button
                size="sm"
                variant="ghost"
                icon={PenLine}
                onClick={() => openModal(REPORT_FORM_ID)}
              >
                {t("edit")}
              </Button>
            )}
          </li>
        ))}
      </ul>

      {isOpen[REPORT_FORM_ID] && <ManageReportCatalogueForm />}
    </Section>
  );
};

export const ManageReportCatalogueForm = ({
  report,
}: {
  report?: ReportCatalogueType;
}) => {
  const t = useTranslations("library");
  const tApp = useTranslations("app");
  const { closeModal } = useModalContext();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReportCatalogueFormInput>({
    resolver: zodResolver(reportCatalogueFormSchema),
    defaultValues: {
      name: report?.name || "",
      description: report?.description || "",
      frameworks: report?.frameworks || [],
      dimensionCodes: report?.dimensionCodes || [],
      active: report?.active || false,
    },
  });

  const onSubmit = (data: ReportCatalogueFormInput) => {
    console.log(data);
  };

  return (
    <ModalWrapper
      id={REPORT_FORM_ID}
      title={report ? "Edit Report" : "Add Report"}
      modalContentClass="px-0!"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="flex flex-col gap-4 px-4">
          <FormInput
            label={t("reportName")}
            id="rc-name"
            {...register("name")}
            error={errors.name?.message}
          />

          <FormInput
            id="description"
            label={t("reportDescription")}
            type="textarea"
            {...register("description")}
            error={errors.description?.message}
          />

          <FormInput
            id="frameworks"
            label={t("frameworks")}
            placeholder={t("commaHint")}
            {...register("frameworks", {
              setValueAs: (val: string | string[]) =>
                Array.isArray(val)
                  ? val
                  : val
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
            })}
            error={errors.frameworks?.message}
          />

          <FormInput
            id="rc-dims"
            label={t("dimensionCodes")}
            placeholder={t("commaHint")}
            {...register("dimensionCodes", {
              setValueAs: (val: string | string[]) =>
                Array.isArray(val)
                  ? val
                  : val
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
            })}
            error={errors.dimensionCodes?.message}
          />

          <FormInput
            id="active"
            label={t("reportActive")}
            type="checkbox"
            {...register("active")}
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-line pt-4 px-4">
          <Button
            variant="secondary"
            onClick={() => closeModal(REPORT_FORM_ID)}
          >
            {tApp("cancel")}
          </Button>
          <Button type="submit">{tApp("save")}</Button>
        </div>
      </form>
    </ModalWrapper>
  );
};
