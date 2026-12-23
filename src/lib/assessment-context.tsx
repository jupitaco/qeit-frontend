"use client";
import { createContext, useContext } from "react";
import type { Full, ScoreResult } from "./types";

/** Everything the assessment screens share, from GET /assessments/:id/full (one call, C5). */
/** The lifecycle dialogs the assessment layout holds, so any of its pages can open them. */
export type LifecycleDialog = "suspend" | "submit" | "permission" | "validate" | "signoff" | "close" | "interim";

export type AssessmentContextValue = Full & {
  /** The live score's trace (`score.result`), or null when the caller may not see scores. */
  result: ScoreResult | null;
  can: (permission: string) => boolean;
  reload: () => Promise<void>;
  lang: "en" | "fr" | "pt";
  /** Open a lifecycle dialog (suspend, submit for review, record permission, validate, sign off, close, interim). */
  act: (dialog: LifecycleDialog) => void;
  /** Run a transition that needs no dialog (start, resume). */
  transition: (transition: "start" | "resume") => Promise<void>;
  busy: boolean;
};

export const AssessmentContext = createContext<AssessmentContextValue | null>(null);

export const useAssessment = () => {
  const value = useContext(AssessmentContext);
  if (!value) throw new Error("useAssessment outside an assessment page");
  return value;
};

/** Criteria in library order, with their dimension, skipping retired ones. */
export const criteriaOf = (library: Full["library"]) =>
  library.dimensions.flatMap((dimension) => dimension.criteria.filter((c) => c.status !== "retired").map((criterion) => ({ criterion, dimension })));

/** Display name for a criterion: its title when the library has titles, else the start of its text. */
export const criterionName = (c: { title: string | null; text: string }) => c.title ?? (c.text.length > 90 ? `${c.text.slice(0, 87)}…` : c.text);
