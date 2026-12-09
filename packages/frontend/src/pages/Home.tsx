import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { logout, me } from "../auth/api";
import { useMusic } from "../audio/music";
import PageLoader from "../components/PageLoader";
import ParentPortal, { type ParentView } from "./ParentPortal";
import StudentHome from "./StudentHome";
import StudentLeaderboards from "./StudentLeaderboards";
import TeacherPortal, { type TeacherView } from "./TeacherPortal";
import AccountSettings from "./AccountSettings";

type User = {
  id: string;
  role: string;
  displayName: string;
};

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useMusic(
    user ? (user.role.toUpperCase() === "STUDENT" ? "student" : "calm") : null
  );

  useEffect(() => {
    let active = true;
    me()
      .then((response) => {
        if (active) setUser(response.user);
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          navigate("/", { replace: true });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate("/");
    }
  }

  if (loading) {
    return <PageLoader message="Loading your dashboard…" />;
  }
  if (!user) {
    return <main className="portal-loading">Data unavailable.</main>;
  }

  const role = user.role.toUpperCase();
  const segment = location.pathname.split("/").filter(Boolean)[1] ?? "";

  if (segment === "settings") {
    return (
      <AccountSettings
        role={role}
        displayName={user.displayName}
        onLogout={handleLogout}
      />
    );
  }

  if (role === "STUDENT") {
    return segment === "leaderboards" ? (
      <StudentLeaderboards
        displayName={user.displayName}
        onLogout={handleLogout}
      />
    ) : (
      <StudentHome displayName={user.displayName} onLogout={handleLogout} />
    );
  }

  if (role === "TEACHER") {
    const view: TeacherView =
      segment === "classes"
        ? "classes"
        : segment === "reports"
          ? "reports"
          : "dashboard";
    return (
      <TeacherPortal
        displayName={user.displayName}
        view={view}
        onLogout={handleLogout}
      />
    );
  }

  const view: ParentView =
    segment === "progress"
      ? "progress"
      : segment === "controls"
        ? "controls"
        : "dashboard";
  return (
    <ParentPortal
      displayName={user.displayName}
      view={view}
      onLogout={handleLogout}
    />
  );
}
