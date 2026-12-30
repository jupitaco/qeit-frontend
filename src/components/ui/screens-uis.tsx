import { getUserInitials } from "@/utils/helpers";
import { cn } from "cn";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Info,
  LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { ReactNode } from "react";
import { ItemsType } from "./form/select/select-input";

export function Section({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
  variant = "card",
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  variant?: "card" | "form";
}) {
  const header = Boolean(title || action);

  if (variant === "form") {
    return (
      <section
        className={cn(
          "flex flex-col gap-1 rounded-xl border border-line bg-subtle p-1",
          className,
        )}
      >
        {header && (
          <div className="flex items-center gap-3 px-2 py-1.5">
            <div className="min-w-0 flex-1">
              {title && <h2 className="text-lg leading-7 text-ink">{title}</h2>}
              {description && (
                <p className="text-sm text-muted">{description}</p>
              )}
            </div>
            {action}
          </div>
        )}
        <div
          className={cn(
            "flex-1 rounded-inner bg-white p-3",

            bodyClassName,
          )}
        >
          {children}
        </div>
      </section>
    );
  }
  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border border-line bg-white",
        className,
      )}
    >
      {header && (
        <div className="flex min-h-13.5 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2.5">
          <div className="min-w-0 flex-1">
            {title && <h2 className="text-base leading-6 text-ink">{title}</h2>}
            {description && (
              <p className="text-sm leading-5 text-muted">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      <div
        className={cn(
          "p-4",
          header ? "rounded-b-xl" : "rounded-xl",
          bodyClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}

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
      {actions && (
        <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:flex-wrap *:w-full sm:*:w-auto">
          {actions}
        </div>
      )}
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

type CalloutTone = "info" | "success" | "amber" | "danger";
const calloutTones: Record<CalloutTone, { box: string; icon: LucideIcon }> = {
  info: { box: "border-[#d9def0] bg-primary-soft text-primary", icon: Info },
  success: {
    box: "border-[#cfe3d4] bg-[#eef7f0] text-[#2f6b3a]",
    icon: CheckCircle2,
  },
  amber: {
    box: "border-[#f0d9a8] bg-[#fff6e3] text-[#7a4f08]",
    icon: AlertTriangle,
  },
  danger: {
    box: "border-[#e5c3b9] bg-danger-soft text-[#8a3a28]",
    icon: AlertTriangle,
  },
};

/** Kit Callout: a tinted box with an 18px icon, an optional medium title, the body, and an optional action. */
export function Callout({
  tone = "info",
  title,
  children,
  action,
  icon,
  className,
}: {
  tone?: CalloutTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  const Icon = icon ?? calloutTones[tone].icon;
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm leading-6 sm:flex-row sm:items-start",
        calloutTones[tone].box,
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 gap-3">
        <Icon size={18} className="mt-0.75 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          {title && <p className="font-medium">{title}</p>}
          {children && <div>{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0 sm:self-center">{action}</div>}
    </div>
  );
}

/**
 * Kit segmented control. Works as a tab list: arrow keys, Home and End move between the
 * options, and only the selected option is in the tab order.
 */
export function SegmentedTabs({
  options,
  basePath,
  activeTab,
}: {
  options: ItemsType[];
  basePath: string;
  activeTab: string;
}) {
  const handleUrl = (tab: string) => {
    const path = new URLSearchParams({ tab: tab });
    return `${basePath}?${path.toString()}`;
  };

  return (
    <nav
      role="tablist"
      className="inline-flex flex-wrap gap-0.5 rounded-xl border border-line bg-subtle p-0.5"
    >
      {options.map((option, index) => (
        <Link
          key={option.value}
          role="tab"
          aria-selected={activeTab === option.value}
          tabIndex={activeTab === option.value ? 0 : -1}
          href={handleUrl(option.value)}
          className={cn(
            "rounded-inner px-4 py-1.5 text-sm transition",
            activeTab === option.value
              ? "bg-white text-ink shadow-tab"
              : "text-muted hover:text-ink",
          )}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}

export function ProgressBar({
  value,
  tone = "primary",
  label,
}: {
  value: number;
  tone?: "primary" | "accent";
  /** Read by screen readers; without it the bar is decorative (the value is shown as text). */
  label?: string;
}) {
  const clamped = Math.round(Math.max(0, Math.min(100, value)));
  return (
    <div
      className="h-1.5 overflow-hidden rounded-full bg-[#e8eaf0]"
      {...(label
        ? {
            role: "progressbar",
            "aria-label": label,
            "aria-valuenow": clamped,
            "aria-valuemin": 0,
            "aria-valuemax": 100,
          }
        : { "aria-hidden": true })}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all",
          tone === "primary" ? "bg-primary" : "bg-iqas-amber",
        )}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

/** The cycle stepper: six stages on a subtle track; done stages show a check, the current one is amber and white. */
export function Stepper({
  steps,
  current,
  label,
  allDone,
}: {
  steps: string[];
  current: number;
  label: string;
  allDone?: boolean;
}) {
  return (
    <ol
      aria-label={label}
      className="grid grid-cols-3 gap-1 rounded-xl bg-subtle p-1 md:grid-cols-6"
    >
      {steps.map((step, index) => {
        const done = index < current || (allDone && index === current);
        const now = index === current;
        return (
          <li
            key={step}
            aria-current={now ? "step" : undefined}
            className={cn(
              "flex min-w-0 items-center gap-2 rounded-inner px-2.5 py-2",
              now && "bg-white shadow-[0_1px_2px_rgba(20,28,56,0.08)]",
            )}
          >
            <span
              className={cn(
                "grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-medium",
                done
                  ? "bg-primary text-white"
                  : now
                    ? "bg-iqas-amber text-iqas-deep"
                    : "border border-line bg-white text-muted",
              )}
            >
              {done ? (
                <Check size={13} strokeWidth={2.5} aria-hidden />
              ) : (
                index + 1
              )}
            </span>
            <span
              className={cn(
                "truncate text-sm leading-5",
                done || now ? "font-medium text-ink" : "text-muted",
              )}
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** A callout in the kit's tones: info (primary), warn (amber) and ok (success). */
export function Notice({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: "info" | "warn" | "ok";
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Callout
      tone={tone === "warn" ? "amber" : tone === "ok" ? "success" : "info"}
      title={title}
      action={action}
    >
      {children}
    </Callout>
  );
}
