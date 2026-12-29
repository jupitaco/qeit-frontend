import { ErrorUI } from "@/components/ui/empty-uis";
import { PaginationProvider } from "@/context/paginate-context";
import { getAssessmentsApi } from "@/services/api/assessments.api";
import { PagesSearchParams } from "@/types/global";
import AssessmentsTable from "./assessments-table";

export default async function Assessments({
  params,
}: {
  params: PagesSearchParams;
}) {
  const { page = 1, status, limit = 10 } = params;
  const rsp = await getAssessmentsApi({
    page: Number(page) || 1,
    status: status === "all" ? undefined : status,
  });

  if (!rsp?.ok) {
    return <ErrorUI code={rsp?.status} message={rsp?.body?.message} />;
  }

  const assData = {
    totalCount: rsp?.body?.items?.length,
    pageSize: Number(limit || 10),
    totalPages: Math.ceil(
      (rsp?.body?.items?.length || 0) / Number(limit || 10),
    ),
    assets: rsp?.body?.items,
  };

  return (
    <PaginationProvider data={assData}>
      <AssessmentsTable />
    </PaginationProvider>
  );
}
