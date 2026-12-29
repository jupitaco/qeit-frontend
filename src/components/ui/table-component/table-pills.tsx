import { formatDate, getStatusColors, getUserInitials } from "@/utils/helpers";
import { cn } from "cn";
import { LucideIcon } from "lucide-react";
import Image from "next/image";
import CopyToClipboardBtn from "../copy-to-clipboard-btn";

export const TableID = ({
  id,
  length = 10,
  slice = true,
  copyIcon = false,
}: {
  length?: number;
  id: string;
  slice?: boolean;
  copyIcon?: boolean;
}) => {
  return (
    <div className="flex items-center gap-1">
      <>{slice ? `${id?.slice(0, length)}...` : id}</>
      {copyIcon && <CopyToClipboardBtn id={id} valueToCopy={id} />}
    </div>
  );
};

export const TableStatus = ({ status }: { status: string }) => {
  return (
    <p
      className={`${getStatusColors(
        status,
      )} flex items-center justify-center gap-1 capitalize`}
    >
      {status?.split("_")?.join(" ")?.toLowerCase()}
    </p>
  );
};

export const TableDate = ({
  date,
  className,
}: {
  className?: string;
  date: string;
}) => {
  return (
    <div className={`${className} flex flex-col gap-1`}>
      {formatDate(date)}
      {date && (
        <span className="text-grey-300 text-xs">{formatDate(date, true)}</span>
      )}
    </div>
  );
};

export const TableRangeDate = ({
  startDate,
  endDate,
  className,
}: {
  className?: string;
  startDate: string;
  endDate: string;
}) => {
  return (
    <span className={cn("flex flex-col gap-1", className)}>
      {formatDate(startDate)} - {formatDate(endDate)}
    </span>
  );
};

export const TableUserAvatar = ({
  image,
  name,
  className,
}: {
  name: string;
  image: string;
  className?: string;
}) => {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div>
        {image ? (
          <Image
            src={image}
            alt={name}
            height={30}
            width={30}
            className="rounded-full"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 shadow">
            <span className="text-sm font-semibold">
              {getUserInitials(name)}
            </span>
          </div>
        )}
      </div>
      <span>{name}</span>
    </div>
  );
};

type BadgeTone =
  | "primary"
  | "warning"
  | "success"
  | "danger"
  | "violet"
  | "neutral";

/** Kit status chip: white, outlined, a 6px dot and coloured 12px text. */
const badgeTones: Record<BadgeTone, { text: string; dot: string }> = {
  neutral: { text: "text-muted", dot: "" },
  primary: { text: "text-primary", dot: "bg-primary" },
  warning: { text: "text-[#8a5a0a]", dot: "bg-iqas-amber" },
  success: { text: "text-[#2f6b3a]", dot: "bg-[#3d8b4f]" },
  danger: { text: "text-[#a94b39]", dot: "bg-danger" },
  violet: { text: "text-[#5a3f8c]", dot: "bg-[#7a5cb8]" },
};

export function StatusBadge({
  icon: Icon,
  status,
  className,
}: {
  tone?: BadgeTone;
  icon?: LucideIcon;
  status: string;
  className?: string;
}) {
  const getStatusColors = (status: string) => {
    const statusLower = status?.split("_")?.join(" ")?.toLowerCase() || "";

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
      return badgeTones["success"];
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
      return badgeTones["danger"];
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
      return badgeTones["warning"];
    }

    if (["routing"].some((s) => statusLower.includes(s))) {
      return badgeTones["primary"];
    }

    return badgeTones["neutral"];
  };

  const isNeutral = getStatusColors(status) === badgeTones["neutral"];

  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md border border-line px-2 text-xs whitespace-nowrap",
        isNeutral ? "bg-ink-50" : "bg-white",
        isNeutral ? "text-ink-50" : getStatusColors(status).text,
        className,
      )}
    >
      {Icon ? (
        <Icon size={12} />
      ) : (
        !isNeutral && (
          <span
            aria-hidden
            className={cn("size-1.5 rounded-full", getStatusColors(status).dot)}
          />
        )
      )}
      {status}
    </span>
  );
}
