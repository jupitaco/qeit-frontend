"use client";

import {
  AlertTriangle,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type {
  ComponentPropsWithRef,
  InputHTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { useEffect, useId, useRef, useState } from "react";

/*
 * Manatzy HR dashboard kit components, themed with the retained IQAS palette.
 * Kit specs: Manrope type; 40px buttons (30px small) with a 12px radius (8px small);
 * 48px form controls; white section cards with a 54px divided header; grey
 * "form container" sections; nested stat cards; outlined status chips with a dot;
 * modals with a 52px divided header and a round close button.
 */

const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "accent"
  | "inverse";
type ButtonSize = "sm" | "md" | "lg";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-hover disabled:bg-primary/40",
  secondary:
    "border border-line-strong bg-white text-ink shadow-[var(--shadow-press)] hover:bg-subtle disabled:text-faint",
  ghost: "text-ink hover:bg-subtle disabled:text-faint",
  danger:
    "border border-[#e5c3b9] bg-white text-danger shadow-[var(--shadow-press)] hover:bg-danger-50",
  accent: "bg-iqas-amber text-iqas-deep hover:bg-[#f7b744] disabled:opacity-40",
  inverse: "border border-white/15 text-white/90 hover:bg-white/10",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-[30px] gap-1.5 rounded-lg px-2.5 text-xs",
  md: "h-10 gap-2 rounded-[var(--radius-control)] px-4 text-sm",
  lg: "h-12 gap-2 rounded-[var(--radius-control)] px-5 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  icon: Icon,
  iconRight: IconRight,
  block,
  className,
  children,
  type = "button",
  ...props
}: ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  block?: boolean;
}) {
  const iconSize = size === "sm" ? 14 : size === "lg" ? 20 : 16;
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center whitespace-nowrap transition disabled:cursor-not-allowed",
        buttonVariants[variant],
        buttonSizes[size],
        // A block button fills the row and shrinks to share it with the buttons beside it.
        block ? "w-full shrink" : "shrink-0",
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={iconSize} aria-hidden />}
      {children}
      {IconRight && <IconRight size={iconSize} aria-hidden />}
    </button>
  );
}

/** A link that looks like a Button: for actions that open another page. */
export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  icon: Icon,
  iconRight: IconRight,
  block,
  className,
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  block?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const iconSize = size === "sm" ? 14 : size === "lg" ? 20 : 16;
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex items-center justify-center whitespace-nowrap transition",
        buttonVariants[variant],
        buttonSizes[size],
        block ? "w-full shrink" : "shrink-0",
        className,
      )}
    >
      {Icon && <Icon size={iconSize} aria-hidden />}
      {children}
      {IconRight && <IconRight size={iconSize} aria-hidden />}
    </Link>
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
    box: "border-[#e5c3b9] bg-danger-50 text-[#8a3a28]",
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
      className={cx(
        "flex flex-col gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-sm leading-6 sm:flex-row sm:items-start",
        calloutTones[tone].box,
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 gap-3">
        <Icon size={18} className="mt-[3px] shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          {title && <p className="font-medium">{title}</p>}
          {children && <div>{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0 sm:self-center">{action}</div>}
    </div>
  );
}

/** A fact in a subtle box: a 12px muted label over a 14px medium value (Pinned configuration). */
export function Fact({
  label,
  value,
  plain,
}: {
  label: ReactNode;
  value: ReactNode;
  plain?: boolean;
}) {
  return (
    <div
      className={cx(
        "flex flex-col gap-1 rounded-[var(--radius-control)] border border-line",
        plain ? "bg-white p-3" : "bg-subtle px-3 py-2.5",
      )}
    >
      <p className="text-xs leading-4 text-muted">{label}</p>
      <p className="text-sm font-medium leading-5 text-ink break-words">
        {value}
      </p>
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
  /** Every stage is done (a closed cycle): the last one still shows as current. */
  allDone?: boolean;
}) {
  return (
    <ol
      aria-label={label}
      className="grid grid-cols-3 gap-1 rounded-[var(--radius-control)] bg-subtle p-1 md:grid-cols-6"
    >
      {steps.map((step, index) => {
        const done = index < current || (allDone && index === current);
        const now = index === current;
        return (
          <li
            key={step}
            aria-current={now ? "step" : undefined}
            className={cx(
              "flex min-w-0 items-center gap-2 rounded-[var(--radius-inner)] px-2.5 py-2",
              now && "bg-white shadow-[0_1px_2px_rgba(20,28,56,0.08)]",
            )}
          >
            <span
              className={cx(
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
              className={cx(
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

/** Table pagination: "1–10 of 70" on the left, Previous, page numbers and Next on the right. */
export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  labels,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  labels: {
    previous: string;
    next: string;
    range: (from: number, to: number, total: number) => string;
    page: (n: number) => string;
  };
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => pages <= 7 || n === 1 || n === pages || Math.abs(n - page) <= 2,
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2">
      <p className="text-xs leading-4 text-muted">
        {labels.range(from, to, total)}
      </p>
      {pages > 1 && (
        <nav
          aria-label={labels.range(from, to, total)}
          className="flex items-center gap-1"
        >
          <button
            type="button"
            disabled={page === 1}
            onClick={() => onPage(page - 1)}
            className="flex h-7 items-center gap-1 rounded-md px-2 text-xs text-ink hover:bg-subtle disabled:text-faint"
          >
            <ChevronLeft size={14} aria-hidden /> {labels.previous}
          </button>
          {near.map((n, i) => (
            <span key={n} className="flex items-center">
              {i > 0 && near[i - 1] !== n - 1 && (
                <span className="px-1 text-xs text-muted">…</span>
              )}
              <button
                type="button"
                aria-label={labels.page(n)}
                aria-current={n === page ? "page" : undefined}
                onClick={() => onPage(n)}
                className={cx(
                  "grid h-7 min-w-7 place-items-center rounded-md px-1.5 text-xs",
                  n === page
                    ? "bg-primary text-white"
                    : "text-ink hover:bg-subtle",
                )}
              >
                {n}
              </button>
            </span>
          ))}
          <button
            type="button"
            disabled={page === pages}
            onClick={() => onPage(page + 1)}
            className="flex h-7 items-center gap-1 rounded-md px-2 text-xs text-ink hover:bg-subtle disabled:text-faint"
          >
            {labels.next} <ChevronRight size={14} aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}

export function IconButton({
  icon: Icon,
  label,
  tone = "light",
  size = "md",
  className,
  ...props
}: ComponentPropsWithRef<"button"> & {
  icon: LucideIcon;
  label: string;
  tone?: "light" | "dark" | "plain";
  /** md: kit 40px header button. sm: kit 28px round close button. */
  size?: "md" | "sm";
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "relative inline-grid shrink-0 place-items-center transition disabled:cursor-not-allowed disabled:opacity-50",
        size === "md"
          ? "h-10 w-10 rounded-[var(--radius-control)]"
          : "h-7 w-7 rounded-full",
        tone === "light" &&
          "border border-line bg-white text-ink hover:bg-subtle",
        tone === "dark" &&
          "border border-white/15 text-white/80 hover:bg-white/10",
        tone === "plain" && "text-muted hover:bg-subtle hover:text-ink",
        className,
      )}
      {...props}
    >
      <Icon size={size === "md" ? 20 : 16} aria-hidden />
    </button>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs leading-4 text-muted">{hint}</p>}
    </div>
  );
}

const controlBase =
  "w-full rounded-[var(--radius-control)] border border-line bg-white text-ink placeholder:text-placeholder outline-none transition focus:border-primary";

/** Kit input: 48px, 16px text. Compact (40px, 14px) for table rows and toolbars. */
const controlSize = (compact?: boolean) =>
  compact ? "h-10 text-sm" : "h-12 text-base";

export function Input({
  prefix,
  icon: Icon,
  compact,
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "prefix"> & {
  prefix?: string;
  icon?: LucideIcon;
  compact?: boolean;
}) {
  if (!prefix && !Icon) {
    return (
      <input
        className={cx(controlBase, controlSize(compact), "px-3", className)}
        {...props}
      />
    );
  }
  return (
    <div
      className={cx(
        "flex items-center gap-2 rounded-[var(--radius-control)] border border-line bg-white px-3 transition focus-within:border-primary",
        controlSize(compact),
        className,
      )}
    >
      {Icon && <Icon size={18} className="shrink-0 text-muted" />}
      {prefix && <span className="font-medium text-ink">{prefix}</span>}
      <input
        className="h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-placeholder"
        {...props}
      />
    </div>
  );
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cx(
        controlBase,
        "min-h-24 px-3 py-3 text-base leading-6",
        className,
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  tone = "light",
  compact,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  tone?: "light" | "dark";
  compact?: boolean;
}) {
  return (
    <div className={cx("relative", className)}>
      <select
        className={cx(
          "w-full appearance-none rounded-[var(--radius-control)] border pl-3 pr-9 outline-none transition",
          controlSize(compact),
          tone === "light"
            ? "border-line bg-white text-ink focus:border-primary"
            : "border-white/15 bg-white/[0.06] text-white focus:border-iqas-amber [&_optgroup]:bg-iqas-navy [&_option]:bg-iqas-navy",
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={18}
        className={cx(
          "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2",
          tone === "light" ? "text-ink" : "text-white/60",
        )}
      />
    </div>
  );
}

/** True when the caller already set the padding, so the default is left off. */
const setsPadding = (className?: string) =>
  /(^|\s)(md:|lg:)?p-/.test(className ?? "");

/**
 * Kit section containers.
 * card: white card, 54px header with a divider, 16px body (dashboard lists, tables).
 * form: grey "Form Container" with a header row and a white inner panel (settings).
 */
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
        className={cx(
          "flex flex-col gap-1 rounded-[var(--radius-control)] border border-line bg-subtle p-1",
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
          className={cx(
            "flex-1 rounded-[var(--radius-inner)] bg-white",
            !setsPadding(bodyClassName) && "p-3",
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
      className={cx(
        "flex flex-col rounded-[var(--radius-control)] border border-line bg-white",
        className,
      )}
    >
      {header && (
        <div className="flex min-h-[54px] flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2.5">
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
        className={cx(
          header ? "rounded-b-[11px]" : "rounded-[11px]",
          !setsPadding(bodyClassName) && "p-4",
          bodyClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "rounded-[var(--radius-control)] border border-line bg-white p-4",
        className,
      )}
    >
      {children}
    </div>
  );
}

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
    <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="text-xl leading-7 text-ink">{title}</h1>
        {description && (
          <p className="max-w-3xl text-base leading-6 text-muted">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto">
          {actions}
        </div>
      )}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: string[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1">
      {items.map((item, index) => {
        const last = index === items.length - 1;
        return (
          <span
            key={`${item}-${index}`}
            className="flex min-w-0 items-center gap-1"
          >
            <span
              className={cx(
                "truncate text-base tracking-[-0.01em] md:text-lg",
                last ? "font-medium text-ink" : "hidden text-muted sm:inline",
              )}
            >
              {item}
            </span>
            {!last && (
              <ChevronRight
                size={20}
                className="hidden shrink-0 text-muted sm:block"
              />
            )}
          </span>
        );
      })}
    </nav>
  );
}

type BadgeTone =
  | "neutral"
  | "primary"
  | "amber"
  | "success"
  | "danger"
  | "violet";

/** Kit status chip: white, outlined, a 6px dot and coloured 12px text. */
const badgeTones: Record<BadgeTone, { text: string; dot: string }> = {
  neutral: { text: "text-muted", dot: "" },
  primary: { text: "text-primary", dot: "bg-primary" },
  amber: { text: "text-[#8a5a0a]", dot: "bg-iqas-amber" },
  success: { text: "text-[#2f6b3a]", dot: "bg-[#3d8b4f]" },
  danger: { text: "text-[#a94b39]", dot: "bg-danger" },
  violet: { text: "text-[#5a3f8c]", dot: "bg-[#7a5cb8]" },
};

export function Badge({
  tone = "neutral",
  icon: Icon,
  children,
  className,
}: {
  tone?: BadgeTone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md border border-line px-2 text-xs whitespace-nowrap",
        tone === "neutral" ? "bg-[#f9f9fa]" : "bg-white",
        badgeTones[tone].text,
        className,
      )}
    >
      {Icon ? (
        <Icon size={12} />
      ) : (
        tone !== "neutral" && (
          <span
            aria-hidden
            className={cx("h-1.5 w-1.5 rounded-full", badgeTones[tone].dot)}
          />
        )
      )}
      {children}
    </span>
  );
}

/** Kit notification badge: 20px square counter. */
export function CountBadge({
  children,
  tone = "danger",
}: {
  children: ReactNode;
  tone?: "danger" | "accent";
}) {
  return (
    <span
      className={cx(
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

export function Avatar({
  initials,
  color,
  size = "md",
}: {
  initials: string;
  color: string;
  size?: "sm" | "md";
}) {
  return (
    <span
      className={cx(
        "grid shrink-0 place-items-center rounded-full font-semibold text-[#2c2416]",
        size === "md" ? "h-10 w-10 text-sm" : "h-7 w-7 text-[11px]",
      )}
      style={{ backgroundColor: color }}
    >
      {initials}
    </span>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-3"
    >
      <span
        className={cx(
          "relative h-6 w-11 rounded-full transition",
          checked ? "bg-primary" : "bg-[#cfd3dd]",
        )}
      >
        <span
          className={cx(
            "absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all",
            checked ? "left-6" : "left-1",
          )}
        />
      </span>
      <span className="text-sm font-medium text-ink">{label}</span>
    </button>
  );
}

export function Checkbox({
  checked,
  onChange,
  children,
  tone = "light",
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  children: ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cx(
          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-iqas-amber",
          checked
            ? tone === "light"
              ? "border-primary bg-primary text-white"
              : "border-iqas-amber bg-iqas-amber text-iqas-deep"
            : tone === "light"
              ? "border-line-strong bg-white"
              : "border-white/30 bg-white/5",
        )}
      >
        {checked && <Check size={13} strokeWidth={3} />}
      </span>
      <span
        className={cx(
          "text-sm leading-6",
          tone === "light" ? "text-ink" : "text-white/85",
        )}
      >
        {children}
      </span>
    </label>
  );
}

/**
 * Kit segmented control. Works as a tab list: arrow keys, Home and End move between the
 * options, and only the selected option is in the tab order.
 */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  /** What the options choose between, for screen readers. */
  label?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (event: ReactKeyboardEvent, index: number) => {
    const last = options.length - 1;
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? index === 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    onChange(options[next]);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex flex-wrap gap-0.5 rounded-[var(--radius-control)] border border-line bg-subtle p-0.5"
    >
      {options.map((option, index) => (
        <button
          key={option}
          ref={(element) => {
            refs.current[index] = element;
          }}
          type="button"
          role="tab"
          aria-selected={value === option}
          tabIndex={value === option ? 0 : -1}
          onClick={() => onChange(option)}
          onKeyDown={(event) => move(event, index)}
          className={cx(
            "rounded-[var(--radius-inner)] px-4 py-1.5 text-sm transition",
            value === option
              ? "bg-white text-ink shadow-[var(--shadow-tab)]"
              : "text-muted hover:text-ink",
          )}
        >
          {option}
        </button>
      ))}
    </div>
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
        className={cx(
          "h-full rounded-full transition-all",
          tone === "primary" ? "bg-primary" : "bg-iqas-amber",
        )}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

/**
 * Kit stat card: grey shell, white inner panel with a 14px label and a 20px
 * semibold value, and a 12px footer line under it.
 */
/**
 * An "i" button that explains a term. It opens on hover, focus or tap, stays open while the
 * pointer is over it, and closes on Escape or a tap elsewhere (WCAG 1.4.13). The text is
 * always tied to the button as its description, so screen readers hear it on focus.
 */
export function InfoTip({
  term,
  children,
  align = "start",
}: {
  /** The term explained, for the button's name: What “Markets” means. */
  term: string;
  children: ReactNode;
  align?: "start" | "center" | "end";
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onDown = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);
  return (
    <span
      ref={wrap}
      className="relative inline-flex align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={`What “${term}” means`}
        aria-describedby={id}
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="-m-1 grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted transition hover:bg-subtle hover:text-ink"
      >
        <Info size={14} aria-hidden />
      </button>
      <span
        role="tooltip"
        id={id}
        hidden={!open}
        className={cx(
          "absolute top-full z-30 mt-2 w-64 max-w-[80vw] rounded-[10px] bg-[#1b1f2b] px-3 py-2 text-left text-xs font-normal leading-5 text-white shadow-[var(--shadow-float)]",
          align === "start"
            ? "left-0"
            : align === "end"
              ? "right-0"
              : "left-1/2 -translate-x-1/2",
        )}
      >
        {children}
      </span>
    </span>
  );
}

export function StatTile({
  label,
  value,
  hint,
  aside,
  icon: Icon,
  className,
  onClick,
  active,
  info,
  infoAlign,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  /** Right side of the footer, such as a change against last cycle. */
  aside?: ReactNode;
  icon?: LucideIcon;
  className?: string;
  onClick?: () => void;
  active?: boolean;
  /** A plain-language explanation of the figure, behind an "i" button beside the label. */
  info?: ReactNode;
  infoAlign?: "start" | "center" | "end";
}) {
  const body = (
    <>
      <div className="flex flex-col gap-1 rounded-[var(--radius-inner)] bg-white px-2.5 py-2">
        <p className="flex items-start gap-1.5 text-sm leading-5 text-ink">
          {Icon && <Icon size={16} className="mt-0.5 shrink-0 text-muted" />}
          <span className="min-w-0">{label}</span>
          {info && !onClick && (
            <InfoTip
              term={typeof label === "string" ? label : "this figure"}
              align={infoAlign}
            >
              {info}
            </InfoTip>
          )}
        </p>
        <p className="text-xl leading-7 font-semibold text-ink">{value}</p>
      </div>
      {(hint || aside) && (
        <div className="flex min-h-7 items-center justify-between gap-2 px-2.5 py-1 text-xs text-muted">
          <span className="min-w-0">{hint}</span>
          {aside}
        </div>
      )}
    </>
  );
  const shell = cx(
    "flex flex-col gap-0.5 rounded-[var(--radius-control)] border bg-subtle p-0.5 text-left",
    active ? "border-primary" : "border-line",
    className,
  );
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(shell, "transition hover:border-line-strong")}
    >
      {body}
    </button>
  ) : (
    <div className={shell}>{body}</div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  heading: Heading = "p",
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
  /** The element for the title: h1 when the empty state is the whole page. */
  heading?: "h1" | "h2" | "p";
}) {
  return (
    <div className="animate-in flex flex-col items-center rounded-[var(--radius-control)] border border-dashed border-line-strong bg-white px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-[var(--radius-control)] border border-line bg-subtle text-primary">
        <Icon size={22} />
      </span>
      <Heading className="mt-4 text-lg font-medium text-ink">{title}</Heading>
      <p className="mt-1 max-w-md text-sm leading-6 text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

const focusable =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Kit overlay + modal shell. Focus moves into the dialog when it opens, stays inside it
 * while it is open, and returns to where it was when it closes.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  drawer = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** A drawer slides in from the right edge (Upload evidence) instead of a centred dialog. */
  drawer?: boolean;
}) {
  const close = useRef(onClose);
  close.current = onClose;
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  // Remember what had focus before the dialog opened, before any field inside it takes focus.
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current && typeof document !== "undefined") {
    opener.current = document.activeElement as HTMLElement | null;
  }
  wasOpen.current = open;
  useEffect(() => {
    if (!open) return;
    const before = opener.current;
    const box = dialog.current;
    // The dialog takes focus so its title is read first; a field with autoFocus keeps it.
    window.setTimeout(() => {
      if (!box || box.contains(document.activeElement)) return;
      box.focus();
    }, 0);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close.current();
        return;
      }
      if (event.key !== "Tab" || !box) return;
      const items = Array.from(
        box.querySelectorAll<HTMLElement>(focusable),
      ).filter((item) => item.offsetParent !== null);
      if (!items.length) {
        event.preventDefault();
        box.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === box)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (before && document.contains(before)) before.focus();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div
      className={cx(
        "fixed inset-0 z-50 flex bg-[#141c38]/40",
        drawer ? "justify-end" : "items-center justify-center p-4",
      )}
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        className={cx(
          "flex w-full flex-col overflow-hidden border-line bg-white shadow-[var(--shadow-float)] outline-none",
          drawer
            ? "animate-drawer-right h-full max-w-[480px] border-l"
            : cx(
                "animate-pop max-h-[90vh] rounded-[var(--radius-control)] border",
                size === "sm"
                  ? "max-w-[408px]"
                  : size === "md"
                    ? "max-w-lg"
                    : "max-w-2xl",
              ),
        )}
      >
        {title && (
          <div className="flex min-h-[52px] shrink-0 items-center justify-between gap-4 border-b border-line py-2 pl-4 pr-3">
            <h2 id={titleId} className="min-w-0 text-base leading-6 text-ink">
              {title}
            </h2>
            <IconButton icon={X} label="Close" size="sm" onClick={onClose} />
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {description && (
            <p id={descriptionId} className="mb-4 text-sm leading-6 text-muted">
              {description}
            </p>
          )}
          {children}
        </div>
        {footer && (
          <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/** Kit success confirmation: badge, 18px title, 14px body, single action. */
export function SuccessModal({
  open,
  title,
  body,
  actionLabel,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  actionLabel: string;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="flex flex-col items-center gap-8 px-1 py-2 text-center">
        <span className="relative grid h-28 w-28 place-items-center">
          <span className="absolute inset-0 rounded-full bg-iqas-amber/15 blur-xl" />
          <span className="relative grid h-24 w-24 place-items-center rounded-[28px] bg-gradient-to-b from-primary to-[#3d5a99] text-white shadow-[0_18px_30px_rgba(23,40,97,0.28)]">
            <BadgeCheck size={46} strokeWidth={1.8} />
          </span>
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="text-lg font-medium tracking-[-0.01em] text-ink">
            {title}
          </p>
          <p className="text-sm leading-6 text-muted">{body}</p>
        </div>
        <Button size="md" onClick={onClose}>
          {actionLabel}
        </Button>
      </div>
    </Modal>
  );
}

/** Sidebar menu item (kit pill), rendered on the retained navy sidebar. */
export function MenuItem({
  icon: Icon,
  label,
  active,
  badge,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  badge?: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex h-[37px] w-full items-center gap-3 rounded-[var(--radius-control)] px-3 text-left text-sm transition",
        active
          ? "bg-white text-ink"
          : "text-white/65 hover:bg-white/[0.06] hover:text-white",
      )}
    >
      <Icon
        size={20}
        strokeWidth={active ? 2 : 1.7}
        className={active ? "text-primary" : undefined}
      />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge}
    </button>
  );
}

/** Status messages, announced to screen readers through a live region that is always present. */
export function Toast({ message }: { message: string }) {
  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      {message && (
        <div className="animate-in fixed bottom-5 left-1/2 z-[60] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-[var(--radius-control)] border border-line bg-white py-2.5 pl-3 pr-4 text-sm text-ink shadow-[var(--shadow-float)]">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-white">
            <Check size={14} strokeWidth={3} aria-hidden />
          </span>
          {message}
        </div>
      )}
    </div>
  );
}
