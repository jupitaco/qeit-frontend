import type { AuditResponse } from "@/types/admin";
import { buildQueryParams } from "@/utils/helpers";
import { Api } from ".";
import { getSessionUser } from "../session";

export async function getAuditsApi({}) {
  const user = await getSessionUser();
  const assessmentIdParam = user?.memberships[0]?.assessmentId;
  const q = buildQueryParams({ assessmentId: assessmentIdParam, limit: 3 });
  return Api.get<AuditResponse>(`/audits${q}`, {
    auth: true,
  });
}
