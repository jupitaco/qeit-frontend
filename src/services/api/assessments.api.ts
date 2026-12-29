import type {
  DashboardCardsResponse,
  FullAssessmentResponse,
  GetAssessmentsResponse,
} from "@/types/assessments";
import { buildQueryParams } from "@/utils/helpers";
import { Api } from ".";
import { getSessionUser } from "../session";

export async function getDashboardApi() {
  return Api.get<DashboardCardsResponse>("/dashboard", {
    auth: true,
  });
}

export async function getAssessmentsApi({
  page = 1,
  limit = 10,
  status,
}: {
  page?: number;
  limit?: number;
  status?: string;
}) {
  const q = buildQueryParams({ page, limit, status });

  return Api.get<GetAssessmentsResponse>(`/assessments${q}`, {
    auth: true,
  });
}

export async function getAssessmentFullDetailsApi() {
  const user = await getSessionUser();
  const assessmentIdParam = user?.memberships[0]?.assessmentId;
  return Api.get<FullAssessmentResponse>(
    `/assessments/${assessmentIdParam}/full`,
    {
      auth: true,
    },
  );
}
