import type { DashboardNavItem } from "./DashboardLayout";

export const PARENT_NAV: DashboardNavItem[] = [
  { label: "Dashboard", to: "/home" },
  { label: "Progress", to: "/home/progress" },
  { label: "Controls", to: "/home/controls" }
];

export const TEACHER_NAV: DashboardNavItem[] = [
  { label: "Dashboard", to: "/home" },
  { label: "Classes", to: "/home/classes" },
  { label: "Reports", to: "/home/reports" }
];
