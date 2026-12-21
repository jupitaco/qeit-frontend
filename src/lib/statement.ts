import type { RatingTrace } from "./types";

type T = (key: string, values?: Record<string, string | number>) => string;

/**
 * A rating's plain-language account in the reader's language. English shows the engine's own statement; French and
 * Portuguese are composed from the same trace, as the API's exports do.
 */
export function ratingSummary(t: T, locale: string, rating: RatingTrace, kind: "dimension" | "domain"): string {
  if (locale === "en") return rating.statement;
  if (rating.status !== "rated") return t(`notRated_${kind}`);
  const parts = [t("median", { count: rating.median?.count ?? 0 })];
  if (rating.floor) parts.push(t("floor", { id: rating.floor.id, level: rating.floor.level }));
  if (rating.median?.roundedUp) parts.push(t("roundedUp"));
  if (rating.floor?.applied) parts.push(t("heldFloor"));
  if (rating.segmentHold?.applied) parts.push(t("segment"));
  for (const g of rating.gates) if (g.applied) parts.push(t("gate", { id: g.id, cap: g.capLevel ?? "" }));
  for (const f of rating.redFlags) if (f.applied) parts.push(f.capLevel ? t("redFlagCap", { id: f.id, cap: f.capLevel }) : t("redFlagLower", { id: f.id }));
  return `${parts.join("; ")}.`;
}
