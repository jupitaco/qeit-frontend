import { showErrorToast } from "@/lib/toast";

/** Group a number to 2 decimals, e.g. 24000000 -> "24,000,000.00" (no symbol). */
export function formatNumber(
  amount: number | string,
  decimalPlaces: number = 2,
) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(Number(amount));
}

export const formatDate = (date: string, time?: boolean) => {
  return date && time
    ? new Date(date).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : date
      ? new Date(date).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "N/A";
};

/** Compact weekday label, e.g. "Wed 11 Jun" — used on split cards. */
export function formatDayDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(iso));
}

export function formatTime(iso: string) {
  return iso
    ? new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(iso))
    : "N/A";
}

export const getUserInitials = (
  name: string | null | undefined,
  single?: boolean,
) => {
  if (!name) return "";
  const splitedValues = name?.split(" ");

  const fName = splitedValues[0] || "";
  const lName = splitedValues[1] || "";

  return single
    ? name.substring(0, 2).toUpperCase()
    : (fName.slice(0, 1) + lName.slice(0, 1)).toUpperCase();
};

export function debouncer<T>(func: (val: T) => void, delay: number) {
  let timeoutId: NodeJS.Timeout | null = null;

  return (val: T) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      func(val);
    }, delay);
  };
}

export const getStatusColors = (status: string) => {
  const statusLower = status?.split("_")?.join(" ")?.toLowerCase() || "";

  if (statusLower === "disapproved") {
    return "failed";
  }

  if (
    [
      "active",
      "approved",
      "completed",
      "successful",
      "success",
      "verified",
      "confirmed",
      "requested",
      "activated",
      "enabled",
      "paid",
      "sent",
      "succeeded",
    ].some((s) => statusLower.includes(s))
  ) {
    return "success";
  }

  if (
    [
      "declined",
      "failed",
      "rejected",
      "cancelled",
      "refunded",
      "expired",
      "received",
      "overdue",
      "disabled",
      "disapproved",
    ].some((s) => statusLower.includes(s))
  ) {
    return "failed";
  }

  if (
    [
      "awaiting",
      "pending",
      "processing",
      "partially_paid",
      "partially paid",
      "draft",
      "pending",
      "processing",
      "annual pro",
      "draft",
      "merchant confirmation",
      "created",
      "warning",
    ].some((s) => statusLower.includes(s))
  ) {
    return "warning";
  }

  if (["routing"].some((s) => statusLower.includes(s))) {
    return "info";
  }

  return "fall-back";
};

type QueryValueType =
  | string
  | number
  | boolean
  | null
  | undefined
  | Array<string | number | boolean>;

export const buildQueryParams = <T extends Record<string, QueryValueType>>(
  filters: T,
): string => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;

    if (Array.isArray(value)) {
      value.forEach((item) => {
        params.append(key, String(item));
      });
    } else {
      params.append(key, String(value));
    }
  });

  return `?${params.toString()}`;
};

export const formatNumInThousands = (
  number: number | string,
  noDecimal?: boolean,
) => {
  if (!number) {
    return noDecimal ? "0" : "0.00";
  }

  const num = typeof number === "string" ? parseFloat(number) : number;
  const absNum = Math.abs(num);

  // Handle billions (>= 1B)
  if (absNum >= 1_000_000_000) {
    const billions = num / 1_000_000_000;
    const formatted = billions.toFixed(1);
    const final = formatted.endsWith(".0") ? formatted.slice(0, -2) : formatted;
    return `${final}B`;
  }

  // Handle millions (>= 1M)
  if (absNum >= 1_000_000) {
    const millions = num / 1_000_000;
    const formatted = millions.toFixed(1);
    const final = formatted.endsWith(".0") ? formatted.slice(0, -2) : formatted;
    return `${final}M`;
  }

  // Handle thousands (>= 1K)
  if (absNum >= 1_000) {
    const thousands = num / 1_000;
    const formatted = thousands.toFixed(1);
    const final = formatted.endsWith(".0") ? formatted.slice(0, -2) : formatted;
    return `${final}K`;
  }

  // Original formatting for numbers less than 1K
  const [intPart, originalDecimalPart] = number?.toString()?.split(".") || [
    "0",
    "00",
  ];

  const reversedNum = intPart.split("").reverse().join("");

  const formattedVal =
    reversedNum
      .match(/.{1,3}/g)
      ?.join(",")
      .split("")
      .reverse()
      .join("") || "0";

  let decimalPart = originalDecimalPart || "00";
  if (decimalPart.length === 1) {
    decimalPart += "0";
  }

  const formattedValueWithDecimal = Number(
    formattedVal + "." + decimalPart,
  ).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return noDecimal ? formattedVal : formattedValueWithDecimal;
};

// Single reused formatter — constructing Intl.NumberFormat per call is ~10–100×
// the cost of .format() and this runs per transaction row.
const usd2 = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Split parts for a dimmed-cents display: 1284.5 → { sign:'', currency:'$', whole:'1,284', cents:'50' }. */
export const formatCurrencyParts = (value: number, currency = "$") => {
  const [whole, cents = "00"] = usd2.format(Math.abs(value)).split(".");
  return { sign: value < 0 ? "-" : "", currency, whole, cents };
};

/** Full string form: -1284.5 → "-$1,284.50". */
export const formatCurrency = (value: number, currency = "$") => {
  const { sign, whole, cents } = formatCurrencyParts(value, currency);
  return `${sign}${currency}${whole}.${cents}`;
};

/** Split camelCase into Title Case words, e.g. "partiallyPaid" -> "Partially Paid". */
export const formatCamelCase = (value: string) => {
  if (!value) return value;

  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/^./, (char) => char.toUpperCase())
    .trim();
};

export const slugify = (str: string) =>
  str
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export const handleCopyToClipboard = (
  _id: string | number,
  valueToCopy: string,
) => {
  navigator.clipboard.writeText(valueToCopy).catch(() => {
    showErrorToast("Could not copy to clipboard");
    console.error("Could not copy to clipboard");
  });
};

export function saveToLocalStorage<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;

  try {
    const serialized = JSON.stringify(data);
    window.localStorage.setItem(key, serialized);
  } catch (error) {
    console.error(`Error saving key "${key}" to localStorage:`, error);
  }
}

export function getFromLocalStorage<T>(
  key: string,
  fallback: T | null = null,
): T | null {
  if (typeof window === "undefined") return fallback;

  try {
    const item = window.localStorage.getItem(key);
    return item ? (JSON.parse(item) as T) : fallback;
  } catch (error) {
    console.error(`Error reading key "${key}" from localStorage:`, error);
    return fallback;
  }
}

export type CsvColumn<T> = {
  header: string;
  /** Pulled out as a plain value — table `render` returns JSX, which CSV can't use. */
  value: (row: T) => string | number | boolean | null | undefined;
};

/** Build a CSV from rows and hand it to the browser as a download. */
export function exportToCsv<T>(
  filename: string,
  rows: T[],
  columns: CsvColumn<T>[],
) {
  if (!rows?.length) return;

  // Spreadsheet apps treat a cell starting (after whitespace/control chars)
  // with =, +, -, @, tab or CR as a formula; prefixing with a quote forces
  // it to stay plain text. Real numeric/boolean cells are left untouched.
  const FORMULA_PREFIX = /^[\s]*[=+\-@\t\r]/;

  const escape = (val: unknown) => {
    if (val === null || val === undefined) return "";
    if (typeof val === "number" || typeof val === "boolean") {
      return String(val);
    }

    let str = String(val);
    if (FORMULA_PREFIX.test(str)) {
      str = `'${str}`;
    }

    // Wrap in quotes when the value holds a delimiter, quote or newline;
    // doubling embedded quotes is how CSV escapes them.
    return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };

  const csv = [
    columns.map((col) => escape(col.header)).join(","),
    ...rows.map((row) =>
      columns.map((col) => escape(col.value(row))).join(","),
    ),
  ].join("\r\n");

  // The BOM makes Excel read the file as UTF-8 rather than mangling accents.
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const partOfDay = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
};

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
