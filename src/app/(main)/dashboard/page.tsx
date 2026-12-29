import { LeadHome } from "@/components/main/home/home-uis";
import { ErrorUI } from "@/components/ui/empty-uis";
import { getAuditsApi } from "@/services/api/admin.api";
import {
  getAssessmentFullDetailsApi,
  getDashboardApi,
} from "@/services/api/assessments.api";
import { LeadCardType } from "@/types/assessments";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Home",
};

/**
 * Overview (Figma "Overview · …"): one focused view for the role that matters most — the lead's assessment, the
 * owner's criteria, the executive's results, the administrator's workspace health — and a card for every other role.
 */
export default async function HomePage() {
  const [rsp, fullRsp, auditRsp] = await Promise.all([
    getDashboardApi(),
    getAssessmentFullDetailsApi(),
    getAuditsApi(),
  ]);

  if (!rsp?.ok || !fullRsp?.ok || !auditRsp?.ok)
    return (
      <div className="flex flex-col gap-4">
        <ErrorUI
          code={rsp?.status || fullRsp?.status || auditRsp?.status}
          message={
            rsp?.body?.message ||
            fullRsp?.body?.message ||
            auditRsp?.body?.message
          }
        />
      </div>
    );

  // console.log("dah>>", rsp?.body?.cards);

  const leadCard = rsp.body.cards.find(
    (card) => card.kind === "lead",
  ) as LeadCardType;

  return (
    <div className="flex flex-col gap-4">
      <LeadHome
        card={leadCard}
        full={fullRsp?.body}
        audit={auditRsp?.body?.items || []}
      />
    </div>
  );
}
