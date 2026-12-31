import { ErrorUI } from "@/components/ui/empty-uis";
import {
  getLibraryVersionsApi,
  getLibraryWeightSetApi,
  getPrinciplesApi,
  getReportCatalogueApi,
  getScoringRulesApi,
} from "@/services/api/admin.api";
import { RenderPrincinples } from "./princinple-parts";
import { RenderReportCatalogue } from "./report-catalogue";
import { RenderScoringRules } from "./scoring-rules-parts";
import { RenderVersions } from "./version-parts";
import { RenderWeightSet } from "./weight-set-parts";

export default async function Versions() {
  const rsp = await getLibraryVersionsApi();

  if (!rsp?.ok) {
    return <ErrorUI code={rsp?.status} message={rsp?.body?.message} />;
  }

  return <RenderVersions versions={rsp?.body?.items || []} />;
}

export async function WeightSets() {
  const rsp = await getLibraryWeightSetApi();

  if (!rsp?.ok) {
    return <ErrorUI code={rsp?.status} message={rsp?.body?.message} />;
  }

  return <RenderWeightSet weights={rsp?.body?.items || []} />;
}

export async function ScoringRules() {
  const rsp = await getScoringRulesApi();

  if (!rsp?.ok) {
    return <ErrorUI code={rsp?.status} message={rsp?.body?.message} />;
  }

  console.log("scoring>>>", rsp);

  return <RenderScoringRules rules={rsp?.body?.items || []} />;
}

export async function Principles() {
  const rsp = await getPrinciplesApi();

  if (!rsp?.ok) {
    return <ErrorUI code={rsp?.status} message={rsp?.body?.message} />;
  }

  console.log("principles-rsp>>>", rsp);

  return <RenderPrincinples principles={rsp?.body?.items || []} />;
}

export async function ReportCatalogue() {
  const rsp = await getReportCatalogueApi();

  if (!rsp?.ok) {
    return <ErrorUI code={rsp?.status} message={rsp?.body?.message} />;
  }

  console.log("report-catalogue-rsp>>>", rsp);

  return <RenderReportCatalogue catalogue={rsp?.body?.items || []} />;
}

export async function Crosswalk() {
  return (
    <div>
      <h1>Crosswalk</h1>
    </div>
  );
}
