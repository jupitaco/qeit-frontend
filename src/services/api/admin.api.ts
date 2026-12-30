import type {
  AuditResponse,
  DimensionbyCodeResponse,
  LibraryVersionListResponse,
  LibraryVersionResponse,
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
  return Api.get<DimensionbyCodeResponse>(
    `/library/versions/${id}/dimensions/${code}?lang=${lang}`,
    {
      auth: true,
    },
  );
}
