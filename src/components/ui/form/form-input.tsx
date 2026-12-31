"use client";

import { cn } from "cn";
import { Eye, EyeOff } from "lucide-react";
import React, { ChangeEvent, useState, type ReactNode } from "react";
import { ErrorMessage } from "../empty-uis";
import { Checkbox } from "./checkbox/checkbox";
import SelectInput, { ItemsType } from "./select/select-input";

export interface IFormInputProps extends React.InputHTMLAttributes<
  HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
> {
  id: string;
  label?: string | ReactNode;
  name?: string;
  error?: string;
  value?: string | number | readonly string[] | undefined;
  DateTimeValue?: Date | undefined;
  type?:
    | React.HTMLInputTypeAttribute
    | "textarea"
    | "select"
    | "shadSelect"
    | "date"
    | "time";
  inputClassName?: string;
  labelClassName?: string;
  className?: string;
  onChange?: (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => void;
  onDateChange?: (date: Date | undefined) => void;
  onSelectItem?: (value: string) => void;
  onChecked?: (checked: boolean) => void;
  checkValue?: boolean;
  icon?: React.ElementType;
  required?: boolean;
  disabled?: boolean;
  shadcnSelectData?: ItemsType[];
  isLoading?: boolean;
  searchable?: boolean;
  compact?: boolean;
}

/** Kit input: 48px, 16px text. Compact (40px, 14px) for table rows and toolbars. */
const controlSize = (compact?: boolean) =>
  compact ? "h-10 text-sm" : "h-12 text-base";

const FormInput = ({
  className,
  inputClassName,
  labelClassName,
  label,
  type,
  id,
  name,
  onChange,
  onDateChange,
  onChecked,
  onSelectItem,
  icon: Icon,
  placeholder,
  required,
  disabled,
  value,
  error,
  checkValue,
  DateTimeValue,
  shadcnSelectData,
  isLoading,
  searchable,
  compact,
  ...rest
}: IFormInputProps) => {
  const [openDate, setOpenDate] = React.useState(false);
  const [showPassword, setShowPassword] = useState<{ [key: string]: boolean }>(
    {},
  );

  const handleShowPassword = (id: string) => {
    setShowPassword((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDateChange = (date: Date | undefined) => {
    if (onDateChange) {
      onDateChange(date);
      setOpenDate(false);
    }
  };

  const handleShadSelectChange = (value: string | null) => {
    if (onSelectItem) {
      onSelectItem(value ?? "");
    }
  };

  /** Kit input: 48px, 16px text. Compact (40px, 14px) for table rows and toolbars. */
  const controlSize = (compact?: boolean) =>
    compact ? "h-10 text-sm" : "h-12 text-base";

  return (
    <div className={cn("", className)}>
      {type !== "checkbox" && type !== "radio" && label && (
        <label
          htmlFor={id}
          className={cn(labelClassName, "text-sm font-medium text-ink")}
        >
          {label}
        </label>
      )}

      {type === "textarea" ? (
        <textarea
          id={id}
          name={name}
          rows={6}
          onChange={onChange}
          className={cn(
            "form-controls mt-3",
            error ? "errors" : "",
            inputClassName,
          )}
          placeholder={placeholder}
          disabled={disabled}
          value={value}
          required={required}
          {...rest}
        ></textarea>
      ) : type === "shadSelect" ? (
        <SelectInput
          name={String(name)}
          placeholder={placeholder || ""}
          value={String(value)}
          data={shadcnSelectData || []}
          onChange={handleShadSelectChange}
          className={cn(error ? "errors m-0!" : "", "w-full")}
          required={required}
          isLoading={isLoading}
          search={searchable}
        />
      ) : type === "checkbox" || type === "radio" ? (
        <div className="flex items-center gap-2">
          <Checkbox
            id={id}
            name={name}
            onCheckedChange={onChecked}
            className={cn(error ? "errors m-0!" : "", "m-0!")}
            disabled={disabled}
            checked={checkValue}
            required={required}
          />
          <label htmlFor={id} className={`${labelClassName} m-0!`}>
            {label}
            {""}
          </label>
        </div>
      ) : type === "password" ? (
        <div
          className={cn(
            "form-controls mt-1",
            compact ? controlSize(true) : controlSize(false),
            error ? "errors" : "",
            inputClassName,
          )}
        >
          {Icon && <Icon size={18} className="shrink-0 text-muted" />}
          <input
            id={id}
            name={name}
            type={showPassword[id] ? "text" : "password"}
            onChange={onChange}
            className="h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-placeholder"
            placeholder={placeholder}
            value={value}
            disabled={disabled}
            required={required}
            {...rest}
          />
          <span
            className=" cursor-pointer"
            onClick={() => handleShowPassword(id)}
          >
            {showPassword[id] ? (
              <Eye size={18} className="text-muted" />
            ) : (
              <EyeOff size={18} className="text-muted" />
            )}
          </span>
        </div>
      ) : (
        <div
          className={cn(
            "form-controls mt-1",
            compact ? controlSize(true) : controlSize(false),
            error ? "errors" : "",
            inputClassName,
          )}
        >
          {Icon && <Icon size={18} className="shrink-0 text-muted" />}

          <input
            id={id}
            name={name}
            type={type}
            onChange={onChange}
            className="h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-placeholder"
            placeholder={placeholder}
            value={value}
            disabled={disabled}
            required={required}
            {...rest}
          />
        </div>
      )}

      {error && <ErrorMessage message={error} className="mt-2" />}
    </div>
  );
};

export default FormInput;
