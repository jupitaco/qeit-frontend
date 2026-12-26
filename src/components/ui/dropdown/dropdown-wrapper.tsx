"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown/dropdown-menu";
import { cn } from "cn";
 import React from "react";

export interface DropdownAction {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  variant?: "default" | "destructive";
  disabled?: boolean;
  separator?: boolean;
}

interface DropdownWrapperProps {
  trigger: React.ReactNode;
  actions: DropdownAction[];
  label?: string; // Optional label at the top
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
  disabled?: boolean;
}

const DropdownWrapper: React.FC<DropdownWrapperProps> = ({
  trigger,
  actions,
  label,
  align = "center",
  side = "bottom",
  className,
  disabled,
}) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className=" disabled:text-gray-400 text-gray-600 disabled:cursor-not-allowed"
        disabled={disabled}
      >
        {trigger}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        side={side}
        className={cn("flex flex-col", className)}
      >
        {label && <DropdownMenuLabel>{label}</DropdownMenuLabel>}
        {label && <DropdownMenuSeparator />}

        {actions.map((action, index) => (
          <React.Fragment key={index}>
            <DropdownMenuItem
              onClick={action.onClick}
              disabled={action.disabled}
              variant={action.variant}
              className="cursor-pointer"
            >
              {action.icon && <span className="mr-2">{action.icon}</span>}
              {action.label}
            </DropdownMenuItem>
            {action.separator && index < actions.length - 1 && (
              <DropdownMenuSeparator />
            )}
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default DropdownWrapper;
