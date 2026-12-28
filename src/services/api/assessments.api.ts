import type {
  DashboardCardsResponse,
  FullAssessmentResponse,
} from "@/types/assessments";
import { Api } from ".";
import { getSessionUser } from "../session";

export async function getDashboardApi() {
  return Api.get<DashboardCardsResponse>("/dashboard", {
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
