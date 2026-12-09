import { useEffect, useState } from "react";
import { Medal, Trophy } from "lucide-react";
import { apiFetch } from "../api/client";
import { AppFooter } from "../components/AppHeader";
import Skeleton, { SkeletonRows } from "../components/Skeleton";
import StudentHeader from "../components/StudentHeader";
import Sprite from "../components/Sprite";
import { avatarFor, titleFor } from "../game/cosmetics";
import type {
  ClassroomLeaderboardRow,
  GlobalLeaderboardRow
} from "../portals/types";
import "./StudentLeaderboards.css";

interface StudentLeaderboardsProps {
  displayName?: string;
  onLogout?: () => void;
}

export default function StudentLeaderboards({
  displayName,
  onLogout
}: StudentLeaderboardsProps = {}) {
  const [classroomName, setClassroomName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [classRows, setClassRows] = useState<ClassroomLeaderboardRow[]>([]);
  const [globalRows, setGlobalRows] = useState<GlobalLeaderboardRow[]>([]);
  const [ownClassId, setOwnClassId] = useState<number | null>(null);
  const [noClass, setNoClass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [classroom, global] = await Promise.all([
        apiFetch<{
          classroom: { class_id: number | null; name: string | null };
        }>("/api/classrooms/mine"),
        apiFetch<{ leaderboard: GlobalLeaderboardRow[] }>(
          "/api/leaderboards/global"
        )
      ]);
      // A student whose class was deleted has no class leaderboard.
      const classId = classroom.classroom.class_id;
      const local =
        classId === null
          ? { leaderboard: [] }
          : await apiFetch<{
              leaderboard: ClassroomLeaderboardRow[];
            }>(`/api/leaderboards/classroom/${classId}`);
      if (!active) return;
      setNoClass(classId === null);
      setClassroomName(classroom.classroom.name ?? "No class yet");
      setOwnClassId(classroom.classroom.class_id);
      setClassRows(local.leaderboard);
      setGlobalRows(global.leaderboard);
      setLoading(false);
    }
    load().catch(() => {
      if (!active) return;
      setError("Leaderboards could not be loaded.");
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="student-board-page">
      <StudentHeader displayName={displayName} onLogout={onLogout} />
      <main>
        <section className="student-board-heading">
          <Trophy size={46} aria-hidden="true" />
          <p>Friendly competition</p>
          <h1>Leaderboards</h1>
          <span>
            Ranked by XP: 100 XP for each world you clear for the first time.
          </span>
        </section>
        {error && <p className="student-board-error">{error}</p>}
        <div className="student-board-grid">
          <Ranking
            title={classroomName}
            rows={classRows}
            loading={loading}
            noClass={noClass}
          />
          <GlobalRanking
            rows={globalRows}
            ownClassId={ownClassId}
            loading={loading}
          />
        </div>
      </main>
      <AppFooter onLogout={onLogout} />
    </div>
  );
}

function Ranking({
  title,
  rows,
  loading,
  noClass = false
}: {
  title: string | null;
  rows: ClassroomLeaderboardRow[];
  loading: boolean;
  noClass?: boolean;
}) {
  return (
    <section className="student-board-card">
      <h2>
        {title ??
          (loading ? <Skeleton width={180} height={26} /> : "Your classroom")}
      </h2>
      <p>Your class</p>
      {loading && <SkeletonRows rows={5} label="Loading your class ranks" />}
      <ol className="student-board-list">
        {rows.map((row) => (
          <li key={row.user_id} data-me={row.is_me}>
            <span className="student-board-rank">
              {row.rank <= 3 ? <Medal size={22} /> : `#${row.rank}`}
            </span>
            <span className="student-board-who">
              <Sprite
                sheet={avatarFor(row.avatar).sheet}
                height={40}
                playing={false}
              />
              <span>
                <strong>{row.display_name}</strong>
                <small>
                  {titleFor(row.title).name} · Level {row.level}
                </small>
              </span>
            </span>
            <b>{row.xp} XP</b>
          </li>
        ))}
      </ol>
      {!loading && !rows.length && (
        <span>
          {noClass
            ? "Join a class with a code from your teacher to see your class ranks."
            : "No quest scores yet."}
        </span>
      )}
    </section>
  );
}

function GlobalRanking({
  rows,
  ownClassId,
  loading
}: {
  rows: GlobalLeaderboardRow[];
  ownClassId: number | null;
  loading: boolean;
}) {
  return (
    <section className="student-board-card">
      <h2>Top classrooms</h2>
      <p>Across beatBound</p>
      {loading && <SkeletonRows rows={5} label="Loading top classrooms" />}
      <ol className="student-board-list">
        {rows.slice(0, 10).map((row) => (
          <li key={row.class_id} data-me={row.class_id === ownClassId}>
            <span className="student-board-rank">#{row.rank}</span>
            <span>
              <strong>{row.name}</strong>
              <small>{Math.round(row.average_accuracy)}% accuracy</small>
            </span>
            <b>{row.average_xp} avg XP</b>
          </li>
        ))}
      </ol>
      {!loading && !rows.length && <span>No classroom scores yet.</span>}
    </section>
  );
}
