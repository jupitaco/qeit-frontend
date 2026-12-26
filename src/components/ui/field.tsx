import { cn } from "cn";
import { ReactNode } from "react";

const Field = ({
  label,
  value,
  className,
  valueClassName,
  labelClassName,
}: {
  label: string | ReactNode;
  value: string | ReactNode;
  className?: string;
  valueClassName?: string;
  labelClassName?: string;
}) => {
  return (
    <div className={cn("flex justify-between", className)}>
      <h5 className={cn("text-grey-300 text-xs", labelClassName)}>{label}</h5>
      <>
        {typeof value === "string" || typeof value === "number" ? (
          <h5 className={cn("text-sm font-bold", valueClassName)}>{value}</h5>
        ) : (
          value
        )}
      </>
    </div>
  );
};

export default Field;
