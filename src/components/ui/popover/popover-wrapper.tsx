import { cn } from "cn";
import React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { ChevronDown } from "lucide-react";

const PopoverWrapper = ({
  icon,
  className,
  children,
}: {
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => {
  return (
    <Popover>
      <PopoverTrigger>
        <span className="flex  items-center justify-end gap-0.5">
          {icon ? icon : <ChevronDown />}
        </span>
      </PopoverTrigger>

      <PopoverContent
        className={cn(
          "mr-5 min-w-30 justify-center items-center bg-white",
          className,
        )}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
};

export default PopoverWrapper;
