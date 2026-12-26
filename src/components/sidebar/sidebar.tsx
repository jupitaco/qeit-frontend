"use client";

import { cn } from "cn";
import Logout from "../logout/logout";
import BrandLogo from "../ui/brand-logo";
import SidebarLinks, { AuthUserCard } from "./sidebar-ui";

export function Sidebar({ className }: { className?: string }) {
  return (
    <aside
      className={cn(
        "bg-iqas-navy h-screen border-r border-line pb-4 flex flex-col justify-between px-4 w-[18%] ",
        className,
      )}
    >
      <div className="h-(--main-header-height) py-3">
        <BrandLogo isSidebar />
      </div>

      <SidebarLinks />

      <AuthUserCard />

      <Logout />
    </aside>
  );
}
