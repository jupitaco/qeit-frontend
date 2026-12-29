"use client";

import {
  ClipboardCheck,
  FileText,
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  LineChart,
  LucideIcon,
  Settings,
  SlidersHorizontal,
  Target,
  Users,
} from "lucide-react";
import { createContext, ReactNode, use, useState } from "react";

export type NavigationItem = {
  name: string;
  icon: LucideIcon;
  roles: string[];
  href: string;
  modal?: string;
  badge?: number;
};

export type NavigationGroup = {
  label: string;
  navList: NavigationItem[];
};

type SidebarContextType = {
  navigation: NavigationGroup[];
  searchValue: string;
  handleSearch: (value: string) => void;
};

// Several of these routes currently render a stub page (title + subtext
// only, no real data/actions). Their `permissions` are a best-effort guess
// based on the closest related scope in WORKFLOWS.md and should be revisited
// once each module has a real scope.

const navigation: NavigationGroup[] = [
  {
    label: "workspace",
    navList: [
      {
        name: "overview",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: [],
      },

      {
        name: "assessment",
        href: "/assessments",
        icon: ClipboardCheck,
        roles: [],
      },

      {
        name: "evidence",
        href: "/evidence-library",
        icon: FolderOpen,
        roles: [],
      },

      {
        name: "actions",
        href: "/action-plan",
        icon: Target,
        roles: [],
      },
      {
        name: "reports",
        href: "/reports",
        icon: FileText,
        roles: [],
      },
      {
        name: "trends",
        href: "/trends",
        icon: LineChart,
        roles: [],
      },
    ],
  },
  {
    label: "administration",
    navList: [
      {
        name: "team",
        href: "/team-roles",
        icon: Users,
        roles: [],
      },
      {
        name: "configuration",
        href: "/configurations",
        icon: SlidersHorizontal,
        roles: [],
      },
      {
        name: "settings",
        href: "/settings",
        icon: Settings,
        roles: [],
      },
      {
        name: "help",
        href: "/help",
        icon: HelpCircle,
        roles: [],
      },
    ],
  },
];

const SidebarContext = createContext<SidebarContextType>(
  {} as SidebarContextType,
);

export default function SidebarProvider({ children }: { children: ReactNode }) {
  const [searchValue, setSearchValue] = useState("");

  const handleSearch = (value: string) => {
    setSearchValue(value);
  };

  const value: SidebarContextType = {
    navigation,
    searchValue,
    handleSearch,
  };

  return <SidebarContext value={value}>{children}</SidebarContext>;
}

export function useSiderbarContext() {
  const context = use(SidebarContext);

  if (context === undefined) {
    throw new Error("useSiderbar must be used within a SidebarProvider");
  }

  return context;
}
