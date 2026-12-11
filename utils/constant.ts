import {
  Bolt,
  LayoutDashboard,
  Globe,
  Server,
  BadgeCheck,
  Bell,
  BookOpen,
  Clock,
  History,
  Home,
  KeySquare,
  Library,
  LogIn,
  Search,
  Settings,
  Shuffle,
  Sparkles,
  Tags,
  UserRound,
  Users,
} from "@gorth-com/primitive/cores/lucide";
import { secondary, serviceSettingsNavigation, tertiary } from "@/utils/settings-navigation";

import type { User } from "@/modules/utils/interface"

export const publicPrefixes = [
  "/demo",
  "/lab",
  "/sub",
  "/advanced-search",
  "/latest",
  "/recent",
  "/random",
  "/tag",
  "/author",
  "/manga",
  "/info",
  "/novel",
  "/group",
  "/group",
  "/chapter",
  "/history",
  "/library",
  "/notification/inbox",
] as const

export const appGlobal = {
  name: "GorDex",
  description: "Read manga, comics, web novels, and light novels in one place.",
}

export const visitor: User = {
  name: "Visitor",
  email: "visitor@gorth.org",
  avatar: "",
  username: null,
}


export const navShortcut = [
  {
    title: "Home",
    url: "/",
    icon: Home,
    description: "Discover manga, comics, and novels",
  },
  {
    title: "Manga",
    url: "/manga",
    icon: BookOpen,
    description: "Browse manga, manhwa, and manhua",
  },
  {
    title: "Novels",
    url: "/novel",
    icon: Library,
    description: "Browse novels, web novels, and light novels",
  },
  {
    title: "Advanced Search",
    url: "/advanced-search",
    icon: Search,
    description: "Find stories with detailed filters",
  },
]

export const navSignal = [
  {
    title: "Sign In",
    url: "/sign-in",
    icon: LogIn,
  },
  {
    title: "Sign Up",
    url: "/sign-up",
    icon: KeySquare,
  },
]

export const mainSidebar = {
  user: visitor,
  route: "/",
  role: "main",
  brand: { name: appGlobal.name, logo: "/brand/sidebar.svg" },
  navMain: [
    { title: "Home", url: "/", icon: Home, isActive: true },
    {
      title: "Advanced Search",
      url: "/advanced-search",
      icon: Search,
      isActive: true,
    },
    {
      title: "Latest Updates",
      url: "/latest",
      icon: Clock,
      isActive: true,
    },
    {
      title: "New Releases",
      url: "/recent",
      icon: Sparkles,
      isActive: true,
    },
    { title: "Random", url: "/random", icon: Shuffle, isActive: true },
    { title: "Genres", url: "/tag", icon: Tags, isActive: true },
    {
      title: "Translation Groups",
      url: "/group",
      icon: Users,
      isActive: true,
    },
    { title: "Manga", url: "/manga", icon: BookOpen, isActive: true },
    { title: "Novels", url: "/novel", icon: Library, isActive: true },
  ],
  navSecondary: [
    { title: "Libraries", url: "/library", icon: Library },
    { title: "Reading History", url: "/history", icon: History },
    { title: "My Profile", url: "/my-profile", icon: UserRound },
    { title: "Notifications", url: "/notification/inbox", icon: Bell },
    { title: "Publishing desk", url: "/studio", icon: BookOpen },
    { title: "Safety & appeals", url: "/moderation", icon: BadgeCheck },
    { title: "Membership", url: "/billing", icon: KeySquare },
    { title: "Reading settings", url: "/settings/reading", icon: Settings },
    { title: "Content search", url: "/search", icon: Search },
    ...secondary,
  ],
  projects: [],
  navShortcut,
  navDropdown: tertiary,
  navSignal,
}

export const mainFooter = {
  navDropdown: [
    {
      title: "Discover",
      url: "/",
      icon: BookOpen,
      items: mainSidebar.navMain.filter((item) =>
        ["/", "/manga", "/novel", "/advanced-search"].includes(item.url)
      ),
    },
    {
      title: "Community",
      url: "/group",
      icon: Users,
      items: [mainSidebar.navMain[6], mainSidebar.navSecondary[3]],
    },
    {
      title: "Personal",
      url: "/my-library",
      icon: Library,
      items: mainSidebar.navSecondary.slice(0, 3),
    },
  ],
}

export const dashboardSidebar = {
  brand: { name: appGlobal.name, logo: "/brand/sidebar.svg" },
  navSecondary: secondary,
  navDropdown: tertiary,
  navSignal: [],
  projects: [],
};

export const roleSidebars = {
  user: { ...dashboardSidebar, navMain: [{ title: "Dashboard", url: "/user", icon: LayoutDashboard }] },
  vice: { ...dashboardSidebar, navMain: [{ title: "Dashboard", url: "/vice", icon: LayoutDashboard }] },
};

export const adminSidebar = {
  ...dashboardSidebar,
  navMain: [
    { title: "Administration", url: "/admin", icon: LayoutDashboard },
    { title: "External origins", url: "/admin/external-origin", icon: Globe },
    { title: "Services", url: "/admin/service", icon: Server },
  ],
};

export const settingsSidebar = {
  ...dashboardSidebar,
  navMain: [{ title: "General", url: "/settings", icon: Bolt }, ...serviceSettingsNavigation],
};
