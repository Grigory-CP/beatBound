import type { ComponentType } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Welcome from "./pages/Welcome";
import Home from "./pages/Home";
import ParentDashboard from "./pages/ParentDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import DashboardPlaceholder from "./pages/DashboardPlaceholder";
import QuestMap from "./pages/QuestMap";
import BattleArena from "./pages/BattleArena";
import { PARENT_NAV, TEACHER_NAV } from "./components/dashboardNav";
import { parentDashboardMock, teacherDashboardMock } from "./mocks/dashboard";
import { isRole, type Role } from "./auth/roles";

function RolePage({ page: Page }: { page: ComponentType<{ role: Role }> }) {
  const { role } = useParams();
  // key resets form state when switching roles.
  return isRole(role) ? (
    <Page key={role} role={role} />
  ) : (
    <Navigate to="/" replace />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Welcome />} />
      <Route path="/home" element={<Home />} />
      <Route path="/quests" element={<QuestMap />} />
      <Route path="/battle/:levelNumber" element={<BattleArena />} />

      {/* Parent and teacher dashboards: UI skeleton with mock data, not yet
          connected to the backend or to login. */}
      <Route path="/parent" element={<ParentDashboard />} />
      <Route
        path="/parent/progress"
        element={
          <DashboardPlaceholder
            theme="parent"
            nav={PARENT_NAV}
            initials={parentDashboardMock.parentInitials}
            title="Progress"
            description={`A full report of ${parentDashboardMock.childName}’s practice, accuracy and lessons will live here.`}
          />
        }
      />
      <Route
        path="/parent/controls"
        element={
          <DashboardPlaceholder
            theme="parent"
            nav={PARENT_NAV}
            initials={parentDashboardMock.parentInitials}
            title="Controls"
            description="Practice schedule, goals, reminders and access settings will live here."
          />
        }
      />
      <Route path="/teacher" element={<TeacherDashboard />} />
      <Route
        path="/teacher/classes"
        element={
          <DashboardPlaceholder
            theme="teacher"
            nav={TEACHER_NAV}
            initials={teacherDashboardMock.teacherInitials}
            title="Classes"
            description="Create classes, share class codes and see each student’s progress here."
          />
        }
      />
      <Route
        path="/teacher/reports"
        element={
          <DashboardPlaceholder
            theme="teacher"
            nav={TEACHER_NAV}
            initials={teacherDashboardMock.teacherInitials}
            title="Reports"
            description="Class reports on practice time, accuracy and lessons completed will live here."
          />
        }
      />
      <Route path="/signup/:role" element={<RolePage page={Signup} />} />
      <Route path="/login/:role" element={<RolePage page={Login} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
