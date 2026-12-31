"use client";

import { ApiError } from "@/types/global";
import { cn } from "cn";
import { AlertTriangle, LucideIcon, OctagonAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { ReactNode, SVGProps } from "react";
import LogoutBtn from "../logout/logout-btn";
import Button from "./button";

// export const EmptyState = ({
//   title,
//   subtitle,
//   className,
//   iconClassName,
//   icon,
// }: {
//   title?: string;
//   className?: string;
//   iconClassName?: string;
//   subtitle?: string;
//   icon?: ReactNode;
// }) => {
//   return (
//     <section
//       className={cn(
//         "flex flex-col items-center justify-center gap-5",
//         className,
//       )}
//     >
//       <div
//         className={cn(
//           "flex w-3/12 flex-col items-center justify-center",
//           iconClassName,
//         )}
//       >
//         {icon ? icon : <NotFound />}
//       </div>

//       <div className="text-app w-full text-center">
//         {title && <h4>{title}</h4>}
//         {subtitle && <small className="text-body">{subtitle}</small>}
//       </div>
//     </section>
//   );
// };

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  heading: Heading = "p",
}: {
  icon?: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
  /** The element for the title: h1 when the empty state is the whole page. */
  heading?: "h1" | "h2" | "p";
}) {
  return (
    <div className="animate-in flex flex-col items-center rounded-xl border border-dashed border-line-strong bg-white px-6 py-14 text-center">
      {Icon && (
        <span className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-subtle text-primary">
          <Icon size={22} />
        </span>
      )}
      <Heading className="mt-4 text-lg font-medium text-ink">{title}</Heading>
      <p className="mt-1 max-w-md text-sm leading-6 text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export const ErrorMessage = ({
  message,
  className,
}: {
  message: string;
  className?: string;
}) => {
  return (
    <div
      className={cn("text-danger flex items-center gap-2 text-xs", className)}
    >
      <OctagonAlert size={16} />
      <span>{message}</span>
    </div>
  );
};

export const ErrorUI = ({
  code,
  message,
  className,
}: {
  code: number;
  message?: string;
  className?: string;
}) => {
  const isSessionExpired =
    code === 401 &&
    message?.includes("Your session has ended. Please sign in again.");
  return (
    <div
      className={cn(
        "animate-in flex flex-col items-center rounded-xl border border-dashed border-line-strong bg-white px-6 py-14 text-center",
        className,
      )}
    >
      <div className="mx-auto flex w-full max-w-80 flex-col items-center">
        {code === 500 ? (
          <div className="mb-4">
            <ReloadIcon />
          </div>
        ) : (
          <div className="flex w-8/12 flex-col items-center justify-center">
            <NotFound />
          </div>
        )}

        <div className="mb-6 space-y-2 text-center">
          <h3 className="text-lg font-semibold">Error - {code}</h3>
          <p className="text-grey-600 text-sm">{message}</p>
        </div>

        {(code === 500 || code === 504) && <ReloadButton />}
        {isSessionExpired && <LogoutBtn />}
        {code === 400 && <ErrorGoBackButton />}
      </div>
    </div>
  );
};

export function ErrorBox({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const t = useTranslations("app");
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-danger-100 bg-danger-50 p-3 text-sm text-danger-200"
    >
      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p>{message}</p>
      </div>
      {onRetry && <Button onClick={onRetry}>{t("retry")}</Button>}
    </div>
  );
}

/** Every per-item problem the server listed (422 validation and rule errors carry them in `details`). */
export const problemsOf = (
  error: unknown,
): { criterionId?: string; code?: string; message: string }[] => {
  const details = error instanceof ApiError ? error.details : null;
  return Array.isArray(details)
    ? (
        details as { criterionId?: string; code?: string; message: string }[]
      ).filter((d) => d && typeof d.message === "string")
    : [];
};

export function ErrorLog({
  error,
  onRetry,
}: {
  error: Error | string | null;
  onRetry?: () => void;
}) {
  const t = useTranslations("app");
  if (!error) return null;
  const message = typeof error === "string" ? error : error.message;
  const problems =
    typeof error === "string"
      ? []
      : problemsOf(error).filter((p) => p.message !== message);
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-[var(--radius-control)] border border-[#e5c3b9] bg-danger-soft p-3 text-sm text-[#8a3a28]"
    >
      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p>{message}</p>
        {problems.length > 0 && (
          <ul className="mt-1 list-disc pl-5">
            {problems.slice(0, 8).map((p, i) => (
              <li key={i}>{p.message}</li>
            ))}
          </ul>
        )}
      </div>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          {t("retry")}
        </Button>
      )}
    </div>
  );
}

export const ReloadButton = () => {
  const hanldeReload = () => window.location.reload();

  return (
    <Button onClick={hanldeReload} className="pry-btn">
      Reload
    </Button>
  );
};

const ErrorGoBackButton = () => {
  const { back } = useRouter();

  const handlePress = () => {
    back();
  };

  return (
    <Button onClick={handlePress} className="pry-btn px-6">
      Go back
    </Button>
  );
};

export const ReloadIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    width={60}
    height={60}
    viewBox="0 0 60 60"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path
      d="M8.54758 29.2573C9.07216 27.0487 9.9041 24.7578 11.2291 22.4628C17.2166 12.0921 30.467 8.54168 40.8377 14.5292C51.2084 20.5167 54.7588 33.7671 48.7713 44.1378C42.7838 54.5084 29.5334 58.0589 19.1627 52.0714C15.3089 49.8464 12.3899 46.6023 10.5521 42.8854"
      stroke="#98A2B3"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M34.0057 40.17L28.6827 36.9934C27.7555 36.4439 27 35.1218 27 34.04V27"
      stroke="#98A2B3"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5.97921 31.9615L5.01106 21"
      stroke="#98A2B3"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5.979 31.9617L16.2527 30.1579"
      stroke="#98A2B3"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const NotFound = ({ className }: { className?: string }) => (
  <>
    <ReloadIcon />
  </>
);
