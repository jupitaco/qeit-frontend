/** Dates and numbers in the reader's language. */
export const formatDate = (
  value: string | Date | null | undefined,
  locale: string,
) =>
  value
    ? new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(value))
    : "—";

export const formatDateTime = (
  value: string | Date | null | undefined,
  locale: string,
) =>
  value
    ? new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value))
    : "—";

/** A decimal string from the API ("62.5") in the reader's language; "—" when absent. */
export const formatDecimal = (
  value: string | number | null | undefined,
  locale: string,
  digits = 2,
) =>
  value === null || value === undefined || value === ""
    ? "—"
    : new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(
        Number(value),
      );

export const num = (value: string | null | undefined) =>
  value === null || value === undefined || value === "" ? null : Number(value);

/** Today as YYYY-MM-DD (UTC), for date inputs. */
export const today = () => new Date().toISOString().slice(0, 10);

/** Names, phone numbers, emails and long account numbers suggest personal data (NFR-QEIT-06). */
export const mayHoldPersonalData = (...texts: (string | null | undefined)[]) =>
  texts.some(
    (text) =>
      !!text &&
      (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text) ||
        /(\+?\d[\d\s-]{8,}\d)/.test(text) ||
        /\b\d{10,}\b/.test(text)),
  );
