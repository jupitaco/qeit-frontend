import { AssessmentHeader } from "@/components/main/assessments/assessment-header";
import Assessments from "@/components/main/assessments/assessments";
import { SearchParams } from "@/types/global";
import { Metadata } from "next";
import { use } from "react";

export const metadata: Metadata = {
  title: "Assessments",
};

export default function Page({ searchParams }: SearchParams) {
  const params = use(searchParams);
  return (
    <main>
      <AssessmentHeader />
      <Assessments params={params} />
    </main>
  );
}
