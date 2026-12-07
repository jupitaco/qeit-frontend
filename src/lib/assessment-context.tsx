"use client";
import { createContext, useContext } from "react";
import type { Assessment, Library } from "./api";

export type AssessmentData = {
  assessment: Assessment;
  assignments: { dimensionCode: string; userId: string; name: string; role: string }[];
  myDimensions: string[] | null;
  parent: { id: string; title: string } | null;
  institution: { id: string; name: string } | null;
};

export type AssessmentContextValue = AssessmentData & { library: Library | null; reload: () => Promise<void> };

export const AssessmentContext = createContext<AssessmentContextValue | null>(null);

export const useAssessment = () => {
  const value = useContext(AssessmentContext);
  if (!value) throw new Error("useAssessment outside an assessment page");
  return value;
};

/** The criteria an assessment asks: all live criteria, or the first of each dimension for an interim update. */
export const askedCriteria = (library: Library, cycleType: "full" | "interim") =>
  library.dimensions.flatMap((dimension) => (cycleType === "interim" ? dimension.criteria.filter((c) => !c.retired).slice(0, 1) : dimension.criteria.filter((c) => !c.retired)).map((criterion) => ({ ...criterion, dimension })));
