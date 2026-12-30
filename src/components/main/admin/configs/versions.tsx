import { ErrorUI } from "@/components/ui/empty-uis";
import { getLibraryVersionsApi } from "@/services/api/admin.api";
import { RenderVersions } from "./config-parts";

export default async function Versions() {
  const rsp = await getLibraryVersionsApi();

  if (!rsp?.ok) {
    return <ErrorUI code={rsp?.status} message={rsp?.body?.message} />;
  }

  return <RenderVersions versions={rsp?.body?.items || []} />;
}
