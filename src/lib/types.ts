import type { Assessment } from "./api";

export type DomainResult = { index: number; name: string; short: string; question: string; level: number | null; score: number | null; rated: number; dimensions: number };
export type DimensionResult = {
  code: string; name: string; domain: number; principle: number; question: string; score: number | null; levelName: string | null; rule: string;
  floor: { criterionId: string; score: number } | null; heldBy: { criterionId: string; segment: string; level: number; unheld: number } | null; rated: number; asked: number;
};
export type CriterionResult = {
  id: string; dimensionCode: string; title: string; metric: boolean; level: number | null; metricLevel: number | null; measured: number | null;
  measure: { name: string; unit: string; higherIsBetter: boolean; reference: number | null; highBand: number; calibrated: boolean } | null;
  combined: number | null; ceiling: number | null; score: number | null; capped: boolean; confidence: string | null; category: string | null;
  evidenceClass: string | null; notAssessable: boolean; status: string; fromOperationalData: boolean;
  segments: { name: string; kind: string; level: number | null; material: boolean; missingReason?: string | null }[];
};
export type PlanItem = {
  id: string; dimensionCode: string; domain: number; score: number; target: number; priority: "high" | "medium" | "low"; kind: string; effort: "low" | "medium" | "high";
  intervention: string; months: number; causes: { kind: string; criterionId: string; score: number | null; detail: Record<string, unknown> }[];
  ownerName: string | null; ownerUserId: string | null; raciRole: string | null; targetDate: string | null; status: string; playbookRef: string | null; notes: string;
};
export type Provenance = {
  libraryVersion: string; libraryPublishedOn: string; weights: number[] | null; rule: { dimension: string; composite: string }; settings: Record<string, unknown>;
  signoffBody: string; signedOffAt: string | null; signedOffBy: string | null; closedAt: string | null;
};
export type Results = {
  assessmentId: string; title: string; cycleType: string; status: string; official: boolean; computedAt: string; provenance: Provenance;
  composite: number | null; band: string | null; domains: DomainResult[]; dimensions: DimensionResult[]; criteria: CriterionResult[];
  topThree: string[]; priorityMap: { code: string; gap: number; effort: string; priority: string; domain: number }[]; plan: PlanItem[];
  projectedComposite: number | null; counts: { asked: number; answered: number; approved: number; notAssessable: number; rated: number };
};
export type Dashboard = {
  role: string;
  assessments: (Assessment & { myDimensions: string[] | null })[];
  headline: {
    assessmentId: string; title: string; composite: number | null; band: string | null; official: boolean; domains: DomainResult[];
    topThree: (DimensionResult | undefined)[]; plan: PlanItem[]; provenance: Provenance;
  } | null;
};
