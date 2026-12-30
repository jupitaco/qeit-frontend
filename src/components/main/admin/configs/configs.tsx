import { PagesSearchParams } from "@/types/global";
import { ConfigHeader } from "./config-parts";
import Crosswalk from "./crosswalk";
import Principles from "./principles";
import ReportCatalogue from "./report-catalogue";
import ScoringRules from "./scoring-rules";
import Versions from "./versions";
import WeightSets from "./weight-sets";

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
