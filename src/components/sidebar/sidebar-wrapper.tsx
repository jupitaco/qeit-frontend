"use client";

import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer/drawer";
import { useModalContext } from "@/context/modal-context";
import { cn } from "cn";
import { ReactNode } from "react";
import { Sidebar } from "./sidebar";

/** Modal-context id the mobile sidebar drawer is keyed on. */
export const MOBILE_SIDEBAR_ID = "mobile-sidebar";

export function SidebarWrapper({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const { isOpen, closeModal } = useModalContext();

  // Anything actionable inside the drawer — a nav link, a store badge — takes
  // the user somewhere, so the sheet should get out of the way.
  const closeOnNavigate = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) {
      closeModal(MOBILE_SIDEBAR_ID);
    }
  };

  return (
    <Drawer
      swipeDirection="left"
      open={isOpen[MOBILE_SIDEBAR_ID]}
      onOpenChange={(isOpen) => !isOpen && closeModal(MOBILE_SIDEBAR_ID)}
    >
      <DrawerContent
        aria-describedby={undefined}
        className={cn("w-fit overflow-hidden", className)}
      >
        <DrawerHeader className="sr-only">
          <DrawerTitle className="sr-only"></DrawerTitle>
        </DrawerHeader>

        <div onClick={closeOnNavigate} className="contents">
          {children}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export function MobileSidebar() {
  return (
    <SidebarWrapper className="lg:hidden">
      <Sidebar className="h-screen lg:hidden w-full!" />
    </SidebarWrapper>
  );
}
