import { cn } from "cn";
import Link, { LinkProps } from "next/link";
import React, { ComponentPropsWithoutRef } from "react";
import Spinner from "./skeleton/spinner";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "outline"
  | "ghost";

export type ButtonSize = "sm" | "md" | "lg";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white hover:bg-primary-hover disabled:bg-primary/40",
  secondary:
    "border border-line-strong bg-white text-ink shadow-press hover:bg-subtle disabled:text-faint",
  danger: "bg-red-500 text-white hover:opacity-90 disabled:bg-red-500/40",
  outline:
    "border border-line-strong bg-white shadow-press hover:bg-subtle text-ink bg-transparent hover:bg-grey-25",
  ghost: "text-ink hover:bg-subtle disabled:text-faint",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "min-h-10 px-4 py-2 text-xs gap-1.5",
  md: "min-h-[42px] px-6 py-2.5 text-sm gap-2",
  lg: "min-h-12 px-8 py-3 text-base gap-2.5",
};

type BaseButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ElementType;
  iconRight?: React.ElementType;
  block?: boolean;
  isLoading?: boolean;
  contentClassName?: string;
  className?: string;
  iconClassName?: string;
  children: React.ReactNode;
};

type ButtonAsButton = BaseButtonProps &
  Omit<ComponentPropsWithoutRef<"button">, keyof BaseButtonProps> & {
    href?: undefined;
  };

type ButtonAsLink = BaseButtonProps &
  Omit<LinkProps, keyof BaseButtonProps> &
  Omit<ComponentPropsWithoutRef<"a">, keyof BaseButtonProps> & {
    href: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

export function Button({
  variant = "primary",
  size = "sm",
  icon: Icon,
  iconRight: IconRight,
  block = false,
  isLoading = false,
  contentClassName,
  className,
  children,
  iconClassName,
  ...props
}: ButtonProps) {
  const iconSize = size === "sm" ? 14 : size === "lg" ? 18 : 16;

  const isDisabled = "disabled" in props ? Boolean(props.disabled) : false;

  const combinedClasses = cn(
    "inline-flex items-center justify-center rounded-xl font-medium tracking-[0.112px] whitespace-nowrap transition-all duration-150 ease-in-out",
    buttonVariants[variant],
    buttonSizes[size],
    block ? "w-full shrink" : "shrink-0",
    (isLoading || isDisabled) &&
      "opacity-50 cursor-not-allowed pointer-events-none",
    className,
  );

  const innerContent = (
    <span
      className={cn(
        "flex items-center justify-center gap-2 transition-all",
        contentClassName,
      )}
    >
      {isLoading && <Spinner />}
      {!isLoading && Icon && (
        <Icon size={iconSize} aria-hidden className={iconClassName} />
      )}
      {children}
      {IconRight && (
        <IconRight size={iconSize} aria-hidden className={iconClassName} />
      )}
    </span>
  );

  // Automatically render Next.js Link if `href` is passed (no `link={true}` prop needed)
  if ("href" in props && props.href !== undefined) {
    const { href, ...linkProps } = props as ButtonAsLink;
    return (
      <Link href={href} className={combinedClasses} {...linkProps}>
        {innerContent}
      </Link>
    );
  }

  const { type = "button", disabled, ...buttonProps } = props as ButtonAsButton;

  return (
    <button
      type={type}
      disabled={isLoading || disabled}
      className={combinedClasses}
      {...buttonProps}
    >
      {innerContent}
    </button>
  );
}

export default Button;
