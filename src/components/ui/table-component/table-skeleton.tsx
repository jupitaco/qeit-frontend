import { cn } from "cn";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

interface TableSkeletonProps {
  columns: number;
  rows?: number;
  containerClassName?: string;
  className?: string;
}

export default function TableSkeleton({
  columns,
  rows = 5,
  containerClassName,
  className,
}: TableSkeletonProps) {
  return (
    <Table
      containerClassName={cn(
        "rounded-2xl overflow-auto card mt-8",
        containerClassName,
      )}
      className={className}
    >
      <TableHeader className="bg-grey-50 text-white">
        <TableRow>
          {Array.from({ length: columns }).map((_, index) => (
            <TableHead
              key={index}
              className="text-grey-500 text-sm whitespace-nowrap"
            >
              <div className="h-4 bg-white/20 rounded animate-pulse w-20" />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>

      <TableBody>
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <TableRow key={rowIndex}>
            {Array.from({ length: columns }).map((_, colIndex) => (
              <TableCell key={colIndex} className="py-5">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-full max-w-37.5" />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
