import { Badge } from "./ui";
import type { Member } from "@/lib/types";

/** The avatar tints of the design system; a person keeps the same tint everywhere. */
const TINTS = ["#d9b780", "#9fa9c8", "#c7b2d9", "#d9b7ad", "#b9cdb1", "#e5e7ee", "#c9d6e3", "#e3cfa8"];
export const tintFor = (key: string) => TINTS[[...key].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7) % TINTS.length]!;
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("") || "?";

/** The role chip beside a person: Lead in primary, reviewers in violet, the review authority in amber, the rest neutral. */
export function RoleBadge({ member, label }: { member: Pick<Member, "role" | "dimensionCodes">; label: string }) {
  const tone =
    member.role === "assessment_lead" ? "primary" : member.role === "quality_reviewer" ? "violet" : member.role === "review_authority" ? "amber" : "neutral";
  const dims = member.dimensionCodes?.length ? member.dimensionCodes : null;
  const text = dims ? `${label} · ${dims.length > 2 ? `${dims[0]}–${dims[dims.length - 1]}` : dims.join(", ")}` : label;
  return <Badge tone={tone}>{text}</Badge>;
}
