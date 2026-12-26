"use client";
import { cn } from "cn";
import { ReactNode, useState } from "react";
import { ClientSearch } from "../../searches/client-search";
import Spinner from "../../skeleton/spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";

export type ItemsType = {
  id?: string;
  label: string;
  value: string;
  icon?: ReactNode;
};

type SelectInputTypes = {
  label?: string | ReactNode;
  name: string;
  value: string;
  placeholder: string;
  onChange: (value: string | null) => void;
  data: ItemsType[];
  search?: boolean;
  className?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  isLoading?: boolean;
};

export default function SelectInput({
  label,
  name,
  value,
  placeholder,
  onChange,
  data,
  search,
  error,
  className,
  disabled,
  isLoading,
  required,
}: SelectInputTypes) {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const filteredData = q
    ? data.filter((f) => f?.label?.toLowerCase()?.includes(q))
    : data;

  return (
    <div className="">
      {label && (
        <label htmlFor={name} className="mb-2">
          {label}
        </label>
      )}
      <Select
        name={name}
        value={value}
        onValueChange={onChange}
        disabled={disabled || isLoading}
        required={required}
        items={data}
      >
        <SelectTrigger
          className={cn("form-controls", error ? "errors" : "", className)}
        >
          <div className="flex flex-1 justify-between">
            <SelectValue placeholder={placeholder} /> {isLoading && <Spinner />}
          </div>
        </SelectTrigger>
        <SelectContent
          align="start"
          side="bottom"
          sideOffset={6}
          alignItemWithTrigger={false}
          className={cn("", {
            "h-72": search,
            "max-h-72": !search,
          })}
          header={
            search && (
              <div
                className="bg-app pb-1 px-2"
                // Keep keystrokes from reaching Radix Select's typeahead, which
                // would otherwise steal focus from the search input.
                onKeyDown={(e) => e.stopPropagation()}
              >
                <ClientSearch query={query} setQuery={setQuery} />
              </div>
            )
          }
        >
          {query && filteredData?.length === 0 && (
            <p className="p-2">No result matching your search query</p>
          )}
          {filteredData.map((method) => {
            return (
              <SelectItem
                key={method?.id ? method?.id : method.value}
                value={method.value?.toString()}
              >
                <div className="flex items-center gap-2">
                  {method?.icon && method?.icon} {method.label}
                </div>
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}
