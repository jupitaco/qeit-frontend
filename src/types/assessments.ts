import { StatusAndMessage } from "./api";

export type DimensionProgress = {
  dimensionCode: string;
  answered: number;
  total: number;
};

export type AssessmentComposite = {
  mode: string;
  score: string;
  band: string;
  coverage: {
    rated: number;
    total: number;
  };
  notRated: string;
};

type BaseAssessmentCard = {
  assessmentId: string;
  title: string;
  status: string;
};

export type AssessmentKindType =
  | "lead"
  | "owner"
  | "reviewer"
  | "authority"
  | "supervisor"
  | "executive"
  | "participant"
  | "admin"
  | "library";

export type LeadCardType = BaseAssessmentCard & {
  kind: "lead";
  progressByDimension: DimensionProgress[];
  review: {
    submitted: number;
    approved: number;
    rejected: number;
  };
  openConflicts: number;
  imports: number;
};

export type OwnerCardType = BaseAssessmentCard & {
  kind: "owner";
  assigned: number;
  answered: number;
  rejected: {
    criterionId: string;
    reason: string;
  }[];
};

export type ReviewerCardType = BaseAssessmentCard & {
  kind: "reviewer";
  queueSize: number;
};

export type AuthorityCardType = BaseAssessmentCard & {
  kind: "authority";
  readyToValidate: boolean;
  approved: number;
  total: number;
};

export type SupervisorCardType = BaseAssessmentCard & {
  kind: "supervisor";
  composite: AssessmentComposite;
  profile: {
    dimensionCode: string;
    level: string;
  }[];
  evidenceClassMix: Record<string, number>;
};

export type ExecutiveCardType = BaseAssessmentCard & {
  kind: "executive";
  official: boolean;
  topGaps: {
    rank: number;
    dimensionCode: string;
    name: string;
    level: string;
    label: string;
    principles: string[];
    plainText: string;
  }[];
};

export type ParticipantCardType = BaseAssessmentCard & {
  kind: "participant";
  evidenceUploaded: number;
  composite: AssessmentComposite;
};

export type AdminCardType = {
  kind: "admin";
  users: {
    active: number;
    invited: number;
    locked: number;
  };
  activeSessions: number;
  maxConcurrentUsers: number;
  ai: {
    enabled: boolean;
  };
};

export type LibraryCardType = {
  kind: "library";
  versions: number;
  defaultLibrary: string;
  lastReloadAt: string;
};

export type DashboardCardType =
  | LeadCardType
  | OwnerCardType
  | ReviewerCardType
  | AuthorityCardType
  | SupervisorCardType
  | ExecutiveCardType
  | ParticipantCardType
  | AdminCardType
  | LibraryCardType;

export type DashboardCardsResponse = StatusAndMessage & {
  cards: DashboardCardType[];
};

// ==========================================
// Shared / Reusable Primitives
// ==========================================

export type UserRefType = {
  id: string;
  name: string;
};

export type VersionRefType = {
  id: string;
  key: string;
  version: string;
};

export type InstitutionRefType = {
  id: string;
  name: string;
  type: string;
};

// ==========================================
// 1. Assessment
// ==========================================

export type AssessmentDetailsType = {
  id: string;
  title: string;
  kind: string;
  kindLabel: string;
  parentAssessmentId: string | null;
  mode: string;
  scope: string;
  participantInstitution: InstitutionRefType | null;
  cycleLabel: string;
  startDate: string;
  endDate: string;
  status: string;
  reviewMode: string;
  language: string;
  libraryVersion: VersionRefType & {
    status: string;
    label: string;
  };
  weightSet: VersionRefType;
  scoringConfig: VersionRefType;
  questionVersion: string;
  official: boolean;
  myRoles: string[];
  createdAt: string;
  permissionRequired: boolean;
  permission: {
    reference: string;
    recordedAt: string;
    recordedBy: UserRefType;
  } | null;
  validatedAt: string | null;
  validatedBy: UserRefType | null;
  signoff: {
    authorityType: string;
    signedBy: UserRefType;
    at: string;
  } | null;
  closedAt: string | null;
  allowedTransitions: string[];
  progress: {
    criteria: number;
    answered: number;
    submitted: number;
    approved: number;
    rejected: number;
    notAssessable: number;
  };
  effort: {
    expectedHours: string;
    elapsedDays: number;
    targetHours: string;
  };
  interimFocus: {
    criterionIds: string[];
    reasons: Record<string, string>;
  } | null;
  conclusions: {
    ecosystem: string;
    domains: Record<string, string>;
    updatedBy: UserRefType;
    updatedAt: string;
    approvedBy: UserRefType | null;
    approvedAt: string | null;
  } | null;
  comparable: boolean;
  nextDue: string | null;
};

// ==========================================
// 2. Library
// ==========================================

export type IndicatorThresholdType = {
  level: number;
  min: string;
  max: string;
};

export type CriterionIndicatorType = {
  id: string;
  name: string;
  unit: string;
  direction: string;
  referenceMetric: string;
  highBandValue: string;
  calibrationStatus: string;
  thresholds: IndicatorThresholdType[];
  thresholdSource: string;
  requiredCuts: string[];
};

export type CriterionEvidenceExampleType = {
  evidenceClass: "documented" | "independently_verified" | (string & {});
  text: string;
};

export type CriterionRequirementStepType = {
  index: number;
  text: string;
};

export type CriterionRubricType = {
  [key: string]: string;
};

export type LibraryCriterionType = {
  id: string;
  order: number;
  status: string;
  statementRef: string;
  core: boolean;
  title: string;
  text: string;
  principleStatement: string;
  bestPractices: string;
  recommendedStandards: string;
  evidencePrompt: string;
  evidenceExamples: CriterionEvidenceExampleType[];
  requirementSteps: CriterionRequirementStepType[];
  rubric: CriterionRubricType;
  minimumLevel: number;
  indicators: CriterionIndicatorType[];
  frameworkMappings: string[];
  missingGuidance: string[];
};

export type LibraryDimensionType = {
  code: string;
  domain: string;
  order: number;
  name: string;
  definition: string;
  assessmentQuestion: string;
  questionStatus: string;
  principles: {
    number: number;
    code: string;
  }[];
  principleLabels: string[];
  effortHours: string;
  interventionDomain: string;
  criteria: LibraryCriterionType[];
};

export type LibraryGateType = {
  id: string;
  label: string;
  description: string;
  scope: {
    dimension: string;
    domain: string;
  };
  condition: {
    type: string;
    criterionId: string;
    level: number;
  };
  capLevel: number;
};

export type LibraryRedFlag = LibraryGateType & {
  class: string;
};

export type AssessmentLibraryType = {
  libraryKey: string;
  version: string;
  status: string;
  framework: {
    name: string;
    edition: string;
    questionVersion: string;
  };
  language: string;
  levels: {
    level: number;
    key: string;
    label: string;
  }[];
  evidenceClasses: {
    key: string;
    label: string;
    description: string;
  }[];
  qualitativeCategories: {
    key: string;
    label: string;
  }[];
  domains: {
    code: string;
    abbr: string;
    name: string;
    question: string;
    order: number;
  }[];
  dimensions: LibraryDimensionType[];
  gates: LibraryGateType[];
  redFlags: LibraryRedFlag[];
  translationFallbacks: number;
};

// ==========================================
// 3. Responses, Findings, Evidence & Gates
// ==========================================

export type AssessmentResponseItem = {
  id: string;
  criterionId: string;
  findingCode: string;
  revision: number;
  ratingLevel: number | null;
  qualitativeCategory: string;
  improvementLoopClosed: boolean;
  metricValues: {
    indicatorId: string;
    value: string;
    unit: string;
    period: string | null;
    cuts: unknown[];
    missingCuts: string[];
  }[];
  segments: {
    cut: string;
    key: string;
    level: number;
    share: string | number | null;
    material: boolean;
    basis: string | null;
  }[];
  notAssessable: boolean;
  notAssessableNote: string;
  confidenceGrade: string;
  conclusion: string;
  evidenceIds: string[];
  source: string;
  provenance: string;
  status: string;
  enteredBy: UserRefType;
  enteredAt: string;
  clientSavedAt: string;
  lastReview: {
    action: string;
    reason: string;
    reviewer: UserRefType;
    at: string;
  } | null;
};

export type AssessmentFindingType = {
  code: string;
  criterionId: string;
  dimensionCode: string;
};

export type AssessmentEvidenceType = {
  id: string;
  assessmentId: string;
  criterionId: string;
  kind: string;
  originalName: string;
  mime: string;
  sizeBytes: number;
  sha256: string;
  referenceText: string;
  evidenceClass: string;
  contributor: InstitutionRefType | null;
  consentId: string | null;
  measured: boolean;
  provenance: string;
  containsPersonalData: boolean;
  retentionUntil: string;
  retentionRule: string;
  status: string;
  withdrawnReason: string | null;
  uploadedBy: UserRefType;
  uploadedAt: string;
  ai: {
    status: string;
    suggestionId: string | null;
  } | null;
};

export type GateOutcomeType = {
  id: string;
  gateId: string;
  failed: boolean;
  note: string;
  setBy: UserRefType;
  createdAt: string;
};

// ==========================================
// 4. Score & Result Breakdown
// ==========================================

export type CriterionScoreType = {
  status: string;
  qualLevel: string;
  quantLevel: string;
  combined: string;
  cap: {
    evidenceClass: string;
    level: number;
  } | null;
  finalLevel: string;
  confidence: string;
  satisfiedFromOperationalEvidence: boolean;
  evidenceProvided: boolean;
  notes: {
    code: string;
    detail: string;
  }[];
};

export type RuleOutcomeType = {
  id: string;
  met: boolean;
  applied: boolean;
  capLevel: number;
  note: string;
};

export type AggregatedScoreNodeType = {
  status: string;
  level: string;
  label: string;
  score: string;
  band: string;
  confidence: string;
  method: string;
  median: {
    value: string;
    count: number;
    rule: string;
    roundedUp: boolean;
  };
  floor: {
    id: string;
    level: string;
    applied: boolean;
  } | null;
  segmentHold: {
    applied: boolean;
    discrepancies: {
      criterionId: string;
      cut: string;
      key: string;
      level: string;
      share: string;
      materialBy: string;
    }[];
  } | null;
  gates: RuleOutcomeType[];
  redFlags: RuleOutcomeType[];
  evidenceClassCounts: Record<string, number>;
  excluded: {
    id: string;
    status: string;
  }[];
  statement: string;
};

export type PriorityMapItem = {
  rank: number;
  dimensionCode: string;
  domainCode: string;
  principles: string[];
  level: string;
  label: string;
  score: string;
  band: string;
  impact: string;
  gateOrRedFlag: boolean;
  gapAnchor: {
    criterionId: string;
    level: number;
  };
  interventionDomain: string;
  evidenceClassCounts: Record<string, number>;
  confidence: string;
};

export type AssessmentScore = {
  assessmentId: string;
  official: boolean;
  officialLabel: string;
  computedAt: string;
  questions: {
    ratingProfile: string;
    composite: string;
  };
  result: {
    engineVersion: string;
    inputsHash: string;
    mode: string;
    refs: {
      libraryVersion: string;
      weightSet: string;
      scoringConfig: string;
    };
    criteria: Record<string, CriterionScoreType>;
    dimensions: Record<string, AggregatedScoreNodeType>;
    domains: Record<string, AggregatedScoreNodeType>;
    composite: {
      mode: string;
      score: string;
      band: string;
      coverage: {
        rated: number;
        total: number;
      };
      notRated: string;
    };
    priorityMap: PriorityMapItem[];
    evidenceGaps: string[];
    warnings: string[];
  };
};

// ==========================================
// Root Payload Type (matches `Full` in LeadHome)
// ==========================================

export type FullAssessmentType = {
  assessment: AssessmentDetailsType;
  library: AssessmentLibraryType;
  responses: AssessmentResponseItem[];
  findings: AssessmentFindingType[];
  evidence: AssessmentEvidenceType[];
  gateOutcomes: GateOutcomeType[];
  review: {
    submitted: number;
    approved: number;
    rejected: number;
    draft: number;
  };
  permissions: string[];
  score: AssessmentScore | null;
};

export type FullAssessmentResponse = StatusAndMessage & FullAssessmentType;

export type GetAssessmentsResponse = StatusAndMessage & {
  items: AssessmentDetailsType[];
  nextCursor: string;
};
