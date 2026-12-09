import type { ReactNode } from "react";
import AppHeader, { AppFooter } from "./AppHeader";
import "./DashboardLayout.css";

export interface DashboardNavItem {
  label: string;
  to: string;
}

interface DashboardLayoutProps {
  theme: "parent" | "teacher";
  nav: DashboardNavItem[];
  displayName: string;
  onLogout?: () => void;
  children: ReactNode;
}

// Shared page frame for the parent and teacher dashboards: the same top bar
// and footer as the student pages (AppHeader), with this role's tabs.
export default function DashboardLayout({
  theme,
  nav,
  displayName,
  onLogout,
  children
}: DashboardLayoutProps) {
  return (
    <div className={`dash theme-${theme}`}>
      <AppHeader
        items={nav.map((item, index) => ({ ...item, end: index === 0 }))}
        navLabel="Dashboard sections"
        homeTo={nav[0].to}
        displayName={displayName}
        onLogout={onLogout}
      />
      <main className="dash-container dash-main">{children}</main>
      <AppFooter onLogout={onLogout} />
    </div>
  );
}
