import { ReportCatalogueFormInput } from "@/schemas/auth.schema";
import type {
  AuditResponse,
  DimensionByCodeResponse,
  LibraryVersionListResponse,
  LibraryVersionResponse,
  PrincipleResponse,
  ReportCatalogueResponse,
  ScoringRulesResponse,
  WeightSetResponse,
} from "@/types/admin";
import type { LanguageType } from "@/types/global";
import { buildQueryParams } from "@/utils/helpers";
import { Api } from ".";
import { getSessionUser } from "../session";

export async function getAuditsApi() {
  const user = await getSessionUser();
  const assessmentIdParam = user?.memberships[0]?.assessmentId;
  const q = buildQueryParams({ assessmentId: assessmentIdParam, limit: 3 });
  return Api.get<AuditResponse>(`/audit${q}`, {
    auth: true,
  });
}

export async function getLibraryVersionsApi() {
  return Api.get<LibraryVersionListResponse>(`/library/versions`, {
    auth: true,
  });
}

export async function getLibraryVersionByIdApi(id: string, lang: LanguageType) {
  return Api.get<LibraryVersionResponse>(
    `/library/versions/${id}?lang=${lang}`,
    {
      auth: true,
    },
  );
}

export async function getLibraryVersionByIdAndCodeApi(
  id: string,
  code: string,
  lang: LanguageType,
) {
  return Api.get<DimensionByCodeResponse>(
    `/library/versions/${id}/dimensions/${code}?lang=${lang}`,
    {
      auth: true,
    },
  );
}

export async function getLibraryWeightSetApi() {
  return Api.get<WeightSetResponse>(`/library/weight-sets`, {
    auth: true,
  });
}

export async function getScoringRulesApi() {
  return Api.get<ScoringRulesResponse>(`/library/scoring-configs`, {
    auth: true,
  });
}

export async function getPrinciplesApi() {
  return Api.get<PrincipleResponse>(`/library/principles`, {
    auth: true,
  });
}

export async function getReportCatalogueApi() {
  return Api.get<ReportCatalogueResponse>(`/report-catalog`, {
    auth: true,
  });
}

export async function createReportApi(body: ReportCatalogueFormInput) {
  return Api.post<ReportCatalogueFormInput, ReportCatalogueResponse>(
    `/report-catalog`,
    body,
    {
      auth: true,
    },
  );
}

export async function updateReportApi(
  reportId: string,
  body: ReportCatalogueFormInput,
) {
  return Api.patch<ReportCatalogueFormInput, ReportCatalogueResponse>(
    `/report-catalog/${reportId}`,
    body,
    {
      auth: true,
    },
  );
}
