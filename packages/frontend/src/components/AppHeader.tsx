import { useEffect, useRef, useState, type ReactNode } from "react";
import { LogOut, Music, Settings } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { logout, me } from "../auth/api";
import { avatarFor } from "../game/cosmetics";
import { useHideOnScroll } from "../hooks/useHideOnScroll";
import Sprite from "./Sprite";
import "./AppChrome.css";

export interface AppNavItem {
  label: string;
  to: string;
  /** Exact match only (for a section's home, e.g. /home). */
  end?: boolean;
  /** Other path prefixes that also mark this tab as current. */
  alsoActiveOn?: string[];
}

interface AppHeaderProps {
  items: AppNavItem[];
  navLabel: string;
  /** Where the logo goes. */
  homeTo: string;
  /** Leave out to load it from the session. */
  displayName?: string;
  /** Student avatar id for the profile button; initials when left out. */
  avatar?: string | null;
  /** Shown before the profile button (e.g. the student's level). */
  extra?: ReactNode;
  /** Leave out to log out and return to the start page. */
  onLogout?: () => void;
  /** Extra lines in the profile menu (e.g. the parent code). */
  menuExtra?: ReactNode;
}

/**
 * The one top bar for every signed-in page (student, teacher and parent):
 * logo on the left, section tabs in the middle, then the profile button with
 * a small menu (name and Log out). On phones the tabs move to a second row.
 */
export default function AppHeader({
  items,
  navLabel,
  homeTo,
  displayName,
  avatar,
  extra,
  onLogout,
  menuExtra
}: AppHeaderProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [loadedName, setLoadedName] = useState<string | null>(null);
  const name = displayName ?? loadedName ?? "";
  // Phones: the bar slides away while scrolling down, back when scrolling up.
  const hidden = useHideOnScroll();

  useEffect(() => {
    if (displayName !== undefined) return;
    let active = true;
    me()
      .then((response) => {
        if (active) setLoadedName(response.user.displayName);
      })
      .catch(() => {
        // The page itself handles a signed-out visitor.
      });
    return () => {
      active = false;
    };
  }, [displayName]);

  async function handleLogout() {
    if (onLogout) {
      onLogout();
      return;
    }
    try {
      await logout();
    } finally {
      navigate("/");
    }
  }

  return (
    <header className="app-header" data-hidden={hidden}>
      <div className="app-header-inner">
        <Link to={homeTo} className="app-brand">
          <span className="app-brand-tile" aria-hidden="true">
            <Music size={20} strokeWidth={2.5} />
          </span>
          <span className="app-brand-name">beatBound</span>
        </Link>

        <nav className="app-nav" aria-label={navLabel}>
          {items.map((item) => {
            const also = item.alsoActiveOn?.some((prefix) =>
              pathname.startsWith(prefix)
            );
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive || also ? "app-nav-link is-current" : "app-nav-link"
                }
                aria-current={also ? "page" : undefined}
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="app-header-end">
          {extra}
          <AccountMenu
            name={name}
            avatar={avatar}
            extra={menuExtra}
            onLogout={() => void handleLogout()}
          />
        </div>
      </div>
    </header>
  );
}

function initialsOf(name: string) {
  const parts = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function AccountMenu({
  name,
  avatar,
  extra,
  onLogout
}: {
  name: string;
  avatar?: string | null;
  extra?: ReactNode;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onClick(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const look = avatar ? avatarFor(avatar) : null;
  // Fit the whole character inside the square button.
  const spriteHeight = look
    ? Math.round(Math.min(36, (36 * look.sheet.height) / look.sheet.width))
    : 0;

  return (
    <div className="app-account" ref={ref}>
      <button
        type="button"
        className="app-avatar"
        aria-label={`Account menu for ${name || "you"}`}
        aria-expanded={open}
        aria-controls="app-account-menu"
        onClick={() => setOpen((value) => !value)}
      >
        {look ? (
          <Sprite sheet={look.sheet} height={spriteHeight} playing={false} />
        ) : (
          <span className="app-avatar-initials">{initialsOf(name)}</span>
        )}
      </button>
      {open && (
        <div id="app-account-menu" className="app-account-menu">
          <p>
            <small>Signed in as</small>
            <strong>{name || "…"}</strong>
          </p>
          {extra}
          <Link to="/home/settings" className="app-menu-logout">
            <Settings size={17} aria-hidden="true" />
            Settings
          </Link>
          <button type="button" className="app-menu-logout" onClick={onLogout}>
            <LogOut size={17} aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

/** The shared footer: brand line and Log out. */
export function AppFooter({ onLogout }: { onLogout?: () => void }) {
  const navigate = useNavigate();
  async function handleLogout() {
    if (onLogout) {
      onLogout();
      return;
    }
    try {
      await logout();
    } finally {
      navigate("/");
    }
  }
  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <p>
          <span className="app-footer-brand">
            <span className="app-brand-tile" aria-hidden="true">
              <Music size={20} strokeWidth={2.5} />
            </span>
            <strong>beatBound</strong>
          </span>
          <q className="app-footer-slogan">
            Music learning that moves with you.
          </q>
        </p>
        <button
          type="button"
          className="app-footer-logout"
          onClick={() => void handleLogout()}
        >
          <LogOut size={16} aria-hidden="true" /> Log out
        </button>
      </div>
    </footer>
  );
}
