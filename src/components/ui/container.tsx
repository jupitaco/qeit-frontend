import { cn } from "cn";
import React, { ReactNode } from "react";

export default function Container({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <main className={cn("container py-5", className)}>{children}</main>;
}
