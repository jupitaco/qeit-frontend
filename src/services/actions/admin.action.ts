"use server";

import { actionClient, returnAppError } from "@/lib/safe-action";
import { idSchema, reportCatalogueFormSchema } from "@/schemas/auth.schema";
import { createReportApi, updateReportApi } from "../api/admin.api";

export const createReportAction = actionClient
  .inputSchema(reportCatalogueFormSchema)
  .action(async ({ parsedInput }) => {
    const rsp = await createReportApi(parsedInput);

    console.log("create-report-rsp>>", rsp);

    if (!rsp.ok) {
      returnAppError({
        statusCode: rsp.body.code,
        message: rsp.body.message,
      });
    }

    return {
      message: rsp.body.message ?? "Signed in successfully",
    };
  });

export const updateReportAction = actionClient
  .inputSchema(reportCatalogueFormSchema.extend({ reportId: idSchema }))
  .action(async ({ parsedInput }) => {
    const { reportId, ...body } = parsedInput;
    const rsp = await updateReportApi(reportId, body);

    console.log("update-report-rsp>>", rsp);

    if (!rsp.ok) {
      returnAppError({
        statusCode: rsp.body.code,
        message: rsp.body.message,
      });
    }

    return {
      message: rsp.body.message ?? "Report updated successfully",
    };
  });
