import type { DashboardNavItem } from "./DashboardLayout";

export const PARENT_NAV: DashboardNavItem[] = [
  { label: "Dashboard", to: "/parent" },
  { label: "Progress", to: "/parent/progress" },
  { label: "Controls", to: "/parent/controls" }
];

export const TEACHER_NAV: DashboardNavItem[] = [
  { label: "Dashboard", to: "/teacher" },
  { label: "Classes", to: "/teacher/classes" },
  { label: "Reports", to: "/teacher/reports" }
];
