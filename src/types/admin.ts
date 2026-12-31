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

export type DimensionByCodeType = {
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

export type DimensionByCodeResponse = StatusAndMessage & DimensionByCodeType;

export type WeightSetType = {
  id: string;
  key: string;
  version: string;
  isDefault: boolean;
  libraryKey: string;
  description: string;
  contentHash: string;
  weights: Record<string, number>;
};

export type WeightSetResponse = StatusAndMessage & { items: WeightSetType[] };

export type ScoringRulesType = {
  id: string;
  key: string;
  version: string;
  isDefault: boolean;
  contentHash: string;
  status: string;
  description: string;
  config: {
    key: string;
    bands: {
      key: string;
      min: string;
    }[];
    floor: {
      mode: string;
      maxLevelsAboveFloor: number;
    };
    status: string;
    version: string;
    capBasis: string;
    priority: {
      formula: string;
      gapBase: number;
      gateBoost: string;
    };
    rounding: {
      rule: string;
      levelDecimals: number;
      scoreDecimals: number;
    };
    composite: {
      mode: string;
      excludeNotRated: boolean;
    };
    isDefault: boolean;
    ruleOrder: string[];
    evenMedian: string;
    description: string;
    materiality: {
      mode: string;
      minShare: number | null;
    };
    coreFallback: string;
    evidenceCaps: {
      documented: number;
      self_declared: number;
      independently_verified: number;
      operationally_evidenced: number;
    };
    levelToScore: {
      mode: string;
      points: Record<string, string>;
    };
    redFlagEffect: string;
    noEvidencePolicy: string;
    dimensionConfidence: string;
    qualQuantCombination: string;
    qualitativeCategoryLevels: {
      observed: number;
      not_observed: number;
      partly_observed: number;
      broadly_observed: number;
    };
  };
};

export type ScoringRulesResponse = StatusAndMessage & {
  items: ScoringRulesType[];
};

export type PrincipleType = {
  number: number;
  label: string;
  statements: {
    code: string;
    assertionId: string;
    statement: string;
  }[];
};

export type PrincipleResponse = StatusAndMessage & {
  items: PrincipleType[];
};

export type ReportCatalogueType = {
  id: string;
  name: string;
  description: string;
  frameworks: string[];
  dimensionCodes: [];
  active: boolean;
  createdAt: string;
};

export type ReportCatalogueResponse = StatusAndMessage & {
  items: ReportCatalogueType[];
};
