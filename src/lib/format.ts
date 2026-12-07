/** Dates and numbers in the reader's language. */
export const formatDate = (value: string | Date | null | undefined, locale: string) =>
  value ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(value)) : "—";

export const formatDateTime = (value: string | Date | null | undefined, locale: string) =>
  value ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "—";

export const formatScore = (value: number | null | undefined, locale: string) =>
  value === null || value === undefined ? "—" : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);

/** Same rule as the server: the first step not in place gives the level; a step in place needs evidence. */
export const ruleLevel = (steps: ({ inPlace: boolean; evidence: string } | null)[] | null | undefined, count = 4): number | null => {
  for (let index = 0; index < count; index += 1) {
    const answer = steps?.[index];
    if (!answer) return null;
    if (!answer.inPlace) return index + 1;
    if (!answer.evidence.trim()) return null;
  }
  return count + 1;
};

export const measureLevel = (measure: { higherIsBetter: boolean; bands: number[] } | undefined, value: number | null | undefined) => {
  if (!measure || value === null || value === undefined || !Number.isFinite(value)) return null;
  for (let index = measure.bands.length - 1; index >= 0; index -= 1) {
    const band = measure.bands[index];
    if (measure.higherIsBetter ? value >= band : value <= band) return index + 2;
  }
  return 1;
};

/** Names, phone numbers, emails and long account numbers suggest personal data (NFR-QEIT-06). */
export const mayHoldPersonalData = (...texts: (string | null | undefined)[]) =>
  texts.some((text) => !!text && (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text) || /(\+?\d[\d\s-]{8,}\d)/.test(text) || /\b\d{10,}\b/.test(text)));
