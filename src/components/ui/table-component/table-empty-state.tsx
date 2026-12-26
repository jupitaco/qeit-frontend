import { cn } from "cn";
import { Table as LuTable } from "lucide-react";

interface TableEmptyStateProps {
  message?: string;
  description?: string;
  containerClassName?: string;
  className?: string;
}

export default function TableEmptyState({
  message = "No data found",
  description = "There are no records to display at this time.",
  containerClassName,
  className,
}: TableEmptyStateProps) {
  return (
    <div className={cn("rounded-2xl overflow-auto card", containerClassName)}>
      <div
        className={cn(
          "flex flex-col items-center justify-center py-16 px-4",
          className,
        )}
      >
        <div className="rounded-full bg-gray-100 p-6 mb-4">
          <LuTable className="w-12 h-12 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{message}</h3>
        <p className="text-sm text-gray-500 text-center max-w-md">
          {description}
        </p>
      </div>
    </div>
  );
}
