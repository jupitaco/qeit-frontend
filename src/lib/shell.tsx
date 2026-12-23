"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/** What an assessment page tells the app shell: its title, the caller's permissions on it, and what waits on them. */
export type ShellAssessment = {
  id: string;
  title: string;
  permissions: string[];
  /** The assessment runs on a DEMO library, so the top bar shows the Sample data chip. */
  sample: boolean;
  /** Items waiting on the caller, shown as the count beside Assessment in the sidebar. */
  waiting: number;
};

type Shell = {
  assessment: ShellAssessment | null;
  setAssessment: (value: ShellAssessment | null) => void;
  /** Sample data chip for pages outside an assessment (the lists that show DEMO assessments). */
  sample: boolean;
  setSample: (value: boolean) => void;
  /** The last breadcrumb, when the page names it better than its path does ("Review · 1.3-C01"). */
  leaf: string | null;
  setLeaf: (value: string | null) => void;
};

const ShellContext = createContext<Shell>({
  assessment: null,
  setAssessment: () => {},
  sample: false,
  setSample: () => {},
  leaf: null,
  setLeaf: () => {},
});

const LAST = "qeit:last-assessment";

export function ShellProvider({ children }: { children: ReactNode }) {
  const [assessment, setAssessment] = useState<ShellAssessment | null>(null);
  const [sample, setSample] = useState(false);
  const [leaf, setLeaf] = useState<string | null>(null);
  return <ShellContext.Provider value={{ assessment, setAssessment, sample, setSample, leaf, setLeaf }}>{children}</ShellContext.Provider>;
}

export const useShell = () => useContext(ShellContext);

/** An assessment page registers itself with the shell while it is open. */
export function useShellAssessment(value: ShellAssessment | null) {
  const { setAssessment } = useShell();
  const key = value ? JSON.stringify(value) : "";
  useEffect(() => {
    setAssessment(value);
    if (value) rememberAssessment(value.id);
    return () => setAssessment(null);
    // The key carries every field of the value, so the effect runs when any of them changes.
  }, [key, setAssessment]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** A page sets the Sample data chip while it is open. */
export function useShellSample(sample: boolean) {
  const { setSample } = useShell();
  useEffect(() => {
    setSample(sample);
    return () => setSample(false);
  }, [sample, setSample]);
}

/** A page names its last breadcrumb while it is open. */
export function useShellLeaf(leaf: string | null) {
  const { setLeaf } = useShell();
  useEffect(() => {
    setLeaf(leaf);
    return () => setLeaf(null);
  }, [leaf, setLeaf]);
}

const rememberAssessment = (id: string) => {
  try {
    window.localStorage.setItem(LAST, id);
  } catch {
    // Storage can be refused (private windows, sandboxed pages); the sidebar then uses the first membership.
  }
};

export const lastAssessment = () => {
  try {
    return window.localStorage.getItem(LAST);
  } catch {
    return null;
  }
};
