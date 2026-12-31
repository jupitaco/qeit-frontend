import { PagesSearchParams } from "@/types/global";
import Versions, {
  Crosswalk,
  Principles,
  ReportCatalogue,
  ScoringRules,
  WeightSets,
} from "./libraries";
import { ConfigHeader } from "./version-parts";

export default function LibraryPage({ params }: { params: PagesSearchParams }) {
  const activeTab = params?.tab ?? "versions";
  // if (!can("library.read")) return <ErrorLog error={tApp("noAccess")} />;

  let currentTab;

  switch (activeTab) {
    case "weights":
      currentTab = <WeightSets />;
      break;
    case "scoring":
      currentTab = <ScoringRules />;
      break;
    case "principles":
      currentTab = <Principles />;
      break;
    case "crosswalk":
      currentTab = <Crosswalk />;
      break;
    case "catalogue":
      currentTab = <ReportCatalogue />;
      break;
    default:
      currentTab = <Versions />;
      break;
  }
  return (
    <section className="space-y-5">
      <ConfigHeader activeTab={activeTab} />
      {currentTab}
    </section>
  );
}
