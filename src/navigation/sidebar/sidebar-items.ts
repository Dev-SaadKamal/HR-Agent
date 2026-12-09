import {
  Briefcase,
  LayoutDashboard,
  type LucideIcon,
  Mail,
  MessageSquare,
} from "lucide-react";

export type NavBadge = "new" | "soon";

export interface NavSubItem {
  id: string;
  title: string;
  url: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

interface NavItemBase {
  id: string;
  title: string;
  icon?: LucideIcon;
  badge?: NavBadge;
  disabled?: boolean;
  newTab?: boolean;
}

export interface NavMainLinkItem extends NavItemBase {
  url: string;
  subItems?: never;
}

export interface NavMainParentItem extends NavItemBase {
  subItems: NavSubItem[];
}

export type NavMainItem = NavMainLinkItem | NavMainParentItem;

export interface NavGroup {
  id: number;
  label?: string;
  items: NavMainItem[];
}

export const sidebarItems: NavGroup[] = [
  {
    id: 1,
    label: "HR Portal",
    items: [
      {
        id: "hr-dashboard",
        title: "HR Dashboard",
        url: "/dashboard/hr",
        icon: LayoutDashboard,
      },
      {
        id: "candidate-portal",
        title: "Candidate Portal",
        url: "/jobs",
        icon: Briefcase,
        newTab: true,
      },
    ],
  },
  {
    id: 2,
    label: "Communication",
    items: [
      {
        id: "mail",
        title: "Email",
        url: "/mail",
        icon: Mail,
      },
      {
        id: "chat",
        title: "Chat",
        url: "/chat",
        icon: MessageSquare,
      },
    ],
  },
];
