import { cn } from "cn";
import { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import TableEmptyState from "./table-empty-state";
import TableSkeleton from "./table-skeleton";

export interface Column<T> {
  title: string | ReactNode;
  key: keyof T;
  render?: (value: T[keyof T], record: T, index: number) => ReactNode;
  headerClassName?: string;
  columnClassName?: string;
  noMobile?: true;
  stopRowClick?: true;
}

export interface TableComponentProps<T> {
  title?: string;
  columns: Column<T>[];
  data: T[];
  containerClassName?: string;
  className?: string;
  headerClassName?: string;
  headerWrapperClassName?: string;
  path?: string;
  isLoading?: boolean;
  emptyStateMessage?: string;
  emptyStateDescription?: string;
  handleRowClick?: (row: T) => void;
}

export default function TableComponent<T extends Record<string, any>>(
  props: TableComponentProps<T>,
) {
  const {
    title,
    columns,
    data,
    className,
    containerClassName,
    headerWrapperClassName,
    isLoading = false,
    emptyStateMessage = "No data found",
    emptyStateDescription = "There are no records to display at this time.",
    handleRowClick,
  } = props;

  // Show skeleton while loading
  if (isLoading) {
    return (
      <TableSkeleton
        columns={columns.length}
        rows={5}
        containerClassName={containerClassName}
        className={className}
      />
    );
  }

  // Show empty state when no data
  if (!data || data.length === 0) {
    return (
      <TableEmptyState
        message={emptyStateMessage}
        description={emptyStateDescription}
        containerClassName={containerClassName}
        className={className}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Table
        containerClassName={cn(
          "rounded-2xl overflow-auto ",
          containerClassName,
        )}
        className={` ${className ? className : ""} `}
      >
        {title && <TableCaption className="sr-only">{title}</TableCaption>}

        <TableHeader
          className={cn(
            "bg-grey-50 rounded-2xl mb-10!",
            headerWrapperClassName,
          )}
        >
          <TableRow>
            {columns.map((column, index) => (
              <TableHead
                key={index}
                className={cn(
                  "text-grey-400 text-sm whitespace-nowrap",
                  column?.noMobile ? "hidden lg:table-cell" : "",
                )}
              >
                {column.title}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {data.map((row, rowIndex) => (
            <TableRow
              key={row.id || rowIndex}
              onClick={() => handleRowClick && handleRowClick(row)}
            >
              {columns.map((column) => {
                return (
                  <TableCell
                    key={`${rowIndex}-${column.key.toString()}`}
                    className={cn(
                      "text-grey-900 py-5 whitespace-nowrap",
                      column?.noMobile ? "hidden lg:table-cell" : "",
                      handleRowClick ? "cursor-pointer" : "",
                    )}
                    onClick={
                      column.stopRowClick
                        ? (e) => e.stopPropagation()
                        : undefined
                    }
                  >
                    {column.render
                      ? column.render(row[column.key], row, rowIndex)
                      : (row[column.key] as ReactNode)}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
