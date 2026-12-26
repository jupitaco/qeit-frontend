"use client";
import { cn } from "cn";
import { ReactNode, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../../popover/popover"; // Adjust import path
import { ClientSearch } from "../../searches/client-search";
import Spinner from "../../skeleton/spinner";

export type ItemsType = {
  id?: string;
  label: string;
  value: string;
  icon?: ReactNode;
};

type MultiSelectInputTypes = {
  label?: string | ReactNode;
  name: string;
  value: string[]; // Changed from string to string[]
  placeholder: string;
  onChange: (value: string[]) => void; // Changed to return array of strings
  data: ItemsType[];
  search?: boolean;
  className?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  isLoading?: boolean;
};

export default function MultiSelectInput({
  label,
  name,
  value = [],
  placeholder,
  onChange,
  data,
  search,
  error,
  className,
  disabled,
  isLoading,
  required,
}: MultiSelectInputTypes) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const filteredData = q
    ? data.filter((f) => f?.label?.toLowerCase()?.includes(q))
    : data;

  const selectedItems = data.filter((item) => value.includes(item.value));

  const toggleOption = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter((v) => v !== optionValue));
    } else {
      onChange([...value, optionValue]);
    }
  };

  const removeOption = (e: React.MouseEvent, optionValue: string) => {
    e.stopPropagation(); // Prevent opening/closing the popover
    onChange(value.filter((v) => v !== optionValue));
  };

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={name}>
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      {/* Hidden inputs for native form submission compatibility */}
      {value.map((val) => (
        <input key={val} type="hidden" name={name} value={val} />
      ))}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger disabled={disabled}>
          <span
            id={name}
            role="combobox"
            aria-expanded={open}
            className={cn(
              "form-controls flex min-h-10 h-auto w-full items-center justify-between gap-2 text-left",
              error ? "errors" : "",
              disabled && "cursor-not-allowed opacity-50",
              className,
            )}
          >
            <div className="flex flex-1 flex-wrap items-center gap-1.5">
              {selectedItems.length > 0 ? (
                selectedItems.map((item) => (
                  <span
                    key={item.value}
                    className="inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500"
                  >
                    {item.icon && <span className="shrink-0">{item.icon}</span>}
                    {item.label}
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => removeOption(e, item.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          removeOption(
                            e as unknown as React.MouseEvent,
                            item.value,
                          );
                        }
                      }}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="h-3 w-3" />
                    </span>
                  </span>
                ))
              ) : (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isLoading && <Spinner />}
              <ChevronDown className="h-4 w-4 opacity-50" />
            </div>
          </span>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          side="bottom"
          sideOffset={6}
          // Matches the trigger's exact width in Radix Popover
          className={cn("w-(--radix-popover-trigger-width) p-1", {
            "h-72 flex flex-col": search,
            "max-h-72 overflow-y-auto": !search,
          })}
        >
          {search && (
            <div className="bg-app pb-1 shrink-0">
              <ClientSearch query={query} setQuery={setQuery} />
            </div>
          )}

          <div className="flex-1 overflow-y-auto divide-Line divide-y space-y-1">
            {query && filteredData?.length === 0 && (
              <p className="p-2 text-sm text-muted-foreground">
                No result matching your search query
              </p>
            )}

            {filteredData.map((method) => {
              const isSelected = value.includes(method.value);
              return (
                <div
                  key={method?.id ? method?.id : method.value}
                  onClick={() => toggleOption(method.value)}
                  role="option"
                  aria-selected={isSelected}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center justify-between rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
                    isSelected && "bg-gray-100 text-gray-500 font-medium",
                  )}
                >
                  <div className="flex items-center gap-2">
                    {method?.icon && method?.icon}
                    <span>{method.label}</span>
                  </div>

                  {isSelected && <Check className="h-4 w-4 text-primary" />}
                </div>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
