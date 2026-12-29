import {
  BookOpen,
  ClipboardCheck,
  FileText,
  ShieldCheck,
  Users,
  WifiOff,
} from "lucide-react";

export const assessmentStatusData = [
  {
    label: "allStatuses",
    value: "all",
  },
  {
    label: "draft",
    value: "draft",
  },
  {
    label: "in_progress",
    value: "in_progress",
  },
  {
    label: "suspended",
    value: "suspended",
  },
  {
    label: "in_review",
    value: "in_review",
  },
  {
    label: "validated",
    value: "validated",
  },
  {
    label: "closed",
    value: "closed",
  },
];

export const GUIDES = [
  "PRODUCT_GUIDE",
  "ADMIN_GUIDE",
  "IMPLEMENTATION_GUIDE",
  "SCORING",
  "SETUP_AI",
  "RUNBOOK",
] as const;

export const TOPICS = [
  { key: "answer", icon: ClipboardCheck },
  { key: "evidence", icon: FileText },
  { key: "review", icon: ShieldCheck },
  { key: "offline", icon: WifiOff },
  { key: "team", icon: Users },
  { key: "results", icon: BookOpen },
] as const;

export const TABS = [
  { label: "versions", value: "versions" },
  { label: "weights", value: "weights" },
  { label: "scoring", value: "scoring" },
  { label: "principles", value: "principles" },
  { label: "crosswalk", value: "crosswalk" },
  { label: "catalogue", value: "catalogue" },
  { label: "check", value: "check" },
] as const;
