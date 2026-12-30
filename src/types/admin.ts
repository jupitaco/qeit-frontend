import { StatusAndMessage } from "./api";
import {
  LibraryCriterionType,
  LibraryGateType,
  LibraryRedFlag,
} from "./assessments";
export type AuditType = {
  id: number;
  at: string;
  actor: {
    userId: string;
    name: string;
    apiClientId: string;
  };
  action: string;
  entityType: string;
  entityId: string;
  assessmentId: string;
  outcome: string;
  reason: string;
  before: string;
  after: string;
  requestId: string;
};

export type AuditResponse = StatusAndMessage & {
  items: AuditType[];
};

export type FrameworkVersionType = {
  id: string;
  libraryKey: string;
  version: string;
  status: string;
  schemaVersion: string;
  contentHash: string;
  questionVersion: string;
  frameworkName: string;
  dimensionCount: number;
  criterionCount: number;
  loadedAt: string;
  isDefault: boolean;
  label: string;
};

export type FrameworkInfoType = {
  name: string;
  edition: string;
  questionVersion: string;
};

export type MaturityLevelType = {
  level: number;
  key:
    | "critical_gap"
    | "developing"
    | "established"
    | "strong"
    | "leading"
    | (string & {});
  label: string;
};

export type EvidenceClassType = {
  key:
    | "independently_verified"
    | "operationally_evidenced"
    | "documented"
    | "self_declared"
    | (string & {});
  label: string;
  description: string;
};

export type QualitativeCategoryType = {
  key:
    | "observed"
    | "broadly_observed"
    | "partly_observed"
    | "not_observed"
    | "not_applicable"
    | (string & {});
  label: string;
};

export type DomainType = {
  code: string;
  abbr: string;
  name: string;
  question: string;
  order: number;
};

export type DimensionType = {
  code: string;
  domain: string;
  order: number;
  name: string;
  definition: string;
  assessmentQuestion: string;
  questionStatus: "placeholder" | "final" | (string & {});
  principles: string[];
  principleLabels: string[];
  effortHours: number | null;
  interventionDomain: string | null;
  criteria: unknown[];
};

export type FrameworkSlice = {
  libraryKey: string;
  version: string;
  status: string;
  translationFallbacks: number;
  framework: FrameworkInfoType;
  language: string;
  levels: MaturityLevelType[];
  evidenceClasses: EvidenceClassType[];
  qualitativeCategories: QualitativeCategoryType[];
  domains: DomainType[];
  dimensions: DimensionType[];
  gates: LibraryGateType[];
  redFlags: LibraryRedFlag[];
};

export type LibraryVersionType = {
  version: FrameworkVersionType;
  slice: FrameworkSlice;
};

export type LibraryVersionResponse = StatusAndMessage & LibraryVersionType;

export type LibraryVersionListResponse = StatusAndMessage & {
  items: FrameworkVersionType[];
};

export type DimensionCriterionType = {
  id: string;
  order: number;
  status: string;
  statementRef: string | null;
  core: boolean;
  title: string;
  text: string;
  principleStatement: string;
  bestPractices: string;
  recommendedStandards: string;
  evidencePrompt: string;
};

export type DimensionbyCodeType = {
  code: string;
  domain: string;
  order: number;
  name: string;
  definition: string;
  assessmentQuestion: string;
  questionStatus: string;
  principles: string[];
  principleLabels: string[];
  effortHours: number | null;
  interventionDomain: string | null;
  criteria: LibraryCriterionType[];
};

export type DimensionbyCodeResponse = StatusAndMessage & DimensionbyCodeType;
