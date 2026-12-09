import type { ComponentType } from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams
} from "react-router-dom";
import { useMusic, type Track } from "./audio/music";
import MusicToggle from "./components/MusicToggle";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Welcome from "./pages/Welcome";
import Home from "./pages/Home";
import QuestMap from "./pages/QuestMap";
import BattleArena from "./pages/BattleArena";
import Tutorial from "./pages/Tutorial";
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

// Background music per screen. /home picks its own track from the user's
// role (students get "student", teachers and parents "calm").
function musicFor(pathname: string): Track | null {
  if (pathname.startsWith("/battle")) return "battle";
  if (pathname.startsWith("/quests")) return "student";
  if (pathname.startsWith("/home")) return null;
  return "lobby";
}

function MusicDirector() {
  const { pathname } = useLocation();
  useMusic(musicFor(pathname));
  return <MusicToggle />;
}

export default function App() {
  return (
    <>
      <MusicDirector />
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/home/*" element={<Home />} />
        <Route path="/quests" element={<QuestMap />} />
        <Route path="/battle/:levelNumber" element={<BattleArena />} />
        <Route path="/tutorial" element={<Tutorial />} />

        <Route path="/parent/*" element={<Navigate to="/home" replace />} />
        <Route path="/teacher/*" element={<Navigate to="/home" replace />} />
        <Route path="/signup/:role" element={<RolePage page={Signup} />} />
        <Route path="/login/:role" element={<RolePage page={Login} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
