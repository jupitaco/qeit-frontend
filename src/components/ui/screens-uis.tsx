import { getUserInitials } from "@/utils/helpers";
import { cn } from "cn";
import { Info } from "lucide-react";
import { ReactNode } from "react";
import GoBackBtn from "./go-back-btn";

export const IconWrapper = ({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) => {
  return (
    <div
      className={cn(
        "bg-line dark:bg-overlay text-panel-muted dark:text-subtle grid size-10 place-items-center overflow-hidden rounded-full p-2",
        className,
      )}
    >
      {children}
    </div>
  );
};

/**
 * Track + fill meter. `value`/`max` are clamped to a 0–100% width, so callers
 * can pass raw amounts (e.g. paid / total) instead of pre-computing a percent.
 */
export const ProgressBar = ({
  value,
  max = 100,
  className,
  trackClassName,
  indicatorClassName,
  label,
}: {
  value: number;
  max?: number;
  className?: string;
  trackClassName?: string;
  indicatorClassName?: string;
  /** Rendered above the track, e.g. "₦35,000 of ₦70,000". */
  label?: ReactNode;
}) => {
  const percent = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0;

  return (
    <div className={cn("w-full", className)}>
      {label}

      <div
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        className={cn(
          "bg-water dark:bg-overlay h-2 w-full overflow-hidden rounded-full",
          trackClassName,
        )}
      >
        <div
          style={{ width: `${percent}%` }}
          className={cn(
            "bg-brand-500 h-full rounded-full transition-[width] duration-300",
            indicatorClassName,
          )}
        />
      </div>
    </div>
  );
};

/**
 * The same meter as {@link ProgressBar}, drawn round. `children` sit in the
 * hole, so callers own what the ring is reporting (a percent, a count…).
 */
export const ProgressRing = ({
  value,
  max = 100,
  thickness = 14,
  className,
  trackClassName,
  indicatorClassName,
  children,
}: {
  value: number;
  max?: number;
  /** Stroke width in the 160-unit viewBox the ring is drawn in. */
  thickness?: number;
  className?: string;
  trackClassName?: string;
  indicatorClassName?: string;
  children?: ReactNode;
}) => {
  const percent = max > 0 ? Math.min(Math.max((value / max) * 100, 0), 100) : 0;

  const radius = (160 - thickness) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className={cn("relative size-44", className)}>
      <svg viewBox="0 0 160 160" className="size-full -rotate-90">
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          strokeWidth={thickness}
          className={cn("stroke-water dark:stroke-overlay", trackClassName)}
        />

        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className={cn(
            "stroke-brand-500 transition-[stroke-dashoffset] duration-500",
            indicatorClassName,
          )}
        />
      </svg>

      <div
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        className="absolute inset-0 grid place-content-center text-center"
      >
        {children}
      </div>
    </div>
  );
};

export const SectionHeader = ({
  title,
  subtext,
  right,
  goBack,
  className,
  wrapperClassName,
}: {
  title: string;
  subtext?: string;
  className?: string;
  wrapperClassName?: string;
  right?: ReactNode;
  goBack?: boolean;
}) => {
  return (
    <header
      className={cn("flex flex-wrap  justify-between gap-3 ", wrapperClassName)}
    >
      {goBack && <GoBackBtn />}

      <div className={cn("flex-1", className)}>
        <h1 className="text-app text-base font-bold md:text-2xl">{title}</h1>
        {subtext && <p className="text-body mt-1 text-sm">{subtext}</p>}
      </div>

      {
        right ? right : <span className="size-10 shrink-0" /> // to create balanxce in the header layout
      }
    </header>
  );
};

/** Kit "Section Header": 20px medium title with 16px muted description. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="text-xl leading-7 text-ink">{title}</h1>
        {description && (
          <p className="max-w-3xl text-base leading-6 text-muted">
            {description}
          </p>
        )}
      </div>
      {actions && actions}
    </header>
  );
}

export const WarningUI = ({ children }: { children: ReactNode }) => {
  return (
    <div className="warning mt-4 flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs">
      <Info className="size-4 shrink-0" />
      {children}
    </div>
  );
};

/** A single avatar — photo when there is one, initials on a tint otherwise. */
export function UserInitialsAvatar({
  name,
  className,
  index,
  single,
}: {
  name: string;
  className?: string;
  index?: number;
  single?: boolean;
}) {
  const getAvatarBgColor = (
    index?: number,
    defaultColor = "bg-primary",
  ): string => {
    const colors = [
      "bg-emerald-100 text-emerald-700",
      "bg-blue-100 text-blue-700",
      "bg-orange-100 text-orange-700",
      "bg-purple-100 text-purple-700",
      "bg-pink-100 text-pink-700",
    ];
    return index ? colors[index % colors.length] : defaultColor;
  };

  return (
    <span
      className={cn(
        "grid grid-cols-1! size-10 m-0! place-items-center place-content-center rounded-full font-semibold text-white",
        getAvatarBgColor(index),
        className,
      )}
    >
      {getUserInitials(name, single)}
    </span>
  );
}

export function CountBadge({
  children,
  tone = "danger",
}: {
  children: ReactNode;
  tone?: "danger" | "accent";
}) {
  return (
    <span
      className={cn(
        "grid h-5 min-w-5 shrink-0 place-items-center rounded px-1 text-xs font-medium",
        tone === "danger"
          ? "bg-[#e5484d] text-white"
          : "bg-iqas-amber text-iqas-deep",
      )}
    >
      {children}
    </span>
  );
}
