import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { LogOut, Music } from "lucide-react";
import "./DashboardLayout.css";

export interface DashboardNavItem {
  label: string;
  to: string;
}

interface DashboardLayoutProps {
  theme: "parent" | "teacher";
  nav: DashboardNavItem[];
  initials: string;
  onLogout?: () => void;
  children: ReactNode;
}

// Shared page frame for the parent and teacher dashboards: top bar with the
// logo, section tabs, "This week" pill and avatar, then the page, then the footer.
export default function DashboardLayout({
  theme,
  nav,
  initials,
  onLogout,
  children
}: DashboardLayoutProps) {
  return (
    <div className={`dash theme-${theme}`}>
      <header className="dash-header">
        <div className="dash-container dash-header-inner">
          <Link to={nav[0].to} className="dash-brand">
            <span className="dash-logo" aria-hidden="true">
              <Music size={24} strokeWidth={2.25} />
            </span>
            <span className="dash-brand-name">beatBound</span>
          </Link>

          <nav className="dash-nav" aria-label="Dashboard sections">
            {nav.map((item, index) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={index === 0}
                className="dash-nav-link"
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="dash-header-end">
            <span className="dash-avatar" aria-label="Your account">
              {initials}
            </span>
          </div>
        </div>
      </header>

      <main className="dash-container dash-main">{children}</main>

      <footer className="dash-footer">
        <div className="dash-container dash-footer-inner">
          <p className="dash-footer-brand">
            <strong>beatBound</strong>
            <span>Music learning that moves with you.</span>
          </p>
          {onLogout ? (
            <button
              type="button"
              className="dash-switch-role"
              onClick={onLogout}
            >
              <LogOut size={16} aria-hidden="true" /> Log out
            </button>
          ) : (
            <Link to="/" className="dash-switch-role">
              Switch role
            </Link>
          )}
        </div>
      </footer>
    </div>
  );
}
