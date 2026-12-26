"use client";

import { useModalContext } from "@/context/modal-context";
import { cn } from "cn";
import { X } from "lucide-react";
import { ReactNode } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "./drawer";

type IDrawer = {
  subtitleClass: string;
  titleClass: string;
  headerClass: string;
  wrapperClass: string;
  className: string;
  footerClass: string;
  id: string;
  icon: ReactNode;
  right: ReactNode;
  title: string | ReactNode;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
  direction: "right" | "left" | "up" | "down";
  closeAction?: () => void;
};

export const DrawerWrapper = ({
  id,
  icon,
  title,
  subtitle,
  titleClass,
  subtitleClass,
  children,
  headerClass,
  wrapperClass,
  footer,
  footerClass,
  className,
  direction = "right",
  right,
  closeAction,
}: Partial<IDrawer>) => {
  const { closeModal, isOpen } = useModalContext();

  return (
    <Drawer
      swipeDirection={direction}
      open={isOpen[String(id)]}
      onOpenChange={(open) => !open && closeModal(String(id))}
    >
      <DrawerContent className={cn("w-11/12 sm:max-w-xl!", wrapperClass)}>
        {icon}

        <DrawerHeader className={cn("flex-row items-center gap-3")}>
          <div className={cn(headerClass, "flex flex-1 flex-col gap-1")}>
            <DrawerTitle className={titleClass}>{title}</DrawerTitle>
            <DrawerDescription className={subtitleClass}>
              {subtitle}
            </DrawerDescription>
          </div>

          <button
            className="size-10 rounded-full bg-grey-50 flex items-center justify-center text-grey-700"
            onClick={() => {
              if (closeAction) {
                closeAction();
              } else {
                closeModal(id!);
              }
            }}
          >
            <X />
          </button>
        </DrawerHeader>

        <div
          className={cn(
            "no-scrollbar flex-1 overflow-y-auto px-4 pt-4",
            className,
          )}
        >
          {children}
        </div>

        {footer && (
          <DrawerFooter className={footerClass}>{footer}</DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  );
};
