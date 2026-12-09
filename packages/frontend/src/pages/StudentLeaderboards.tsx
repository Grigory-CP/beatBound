import { useEffect, useState } from "react";
import { ArrowLeft, Medal, Music, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client";
import type {
  ClassroomLeaderboardRow,
  GlobalLeaderboardRow
} from "../portals/types";
import "./StudentLeaderboards.css";

export default function StudentLeaderboards() {
  const [classroomName, setClassroomName] = useState("Your classroom");
  const [classRows, setClassRows] = useState<ClassroomLeaderboardRow[]>([]);
  const [globalRows, setGlobalRows] = useState<GlobalLeaderboardRow[]>([]);
  const [ownClassId, setOwnClassId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [classroom, global] = await Promise.all([
        apiFetch<{
          classroom: { class_id: number; name: string; teacher_name: string };
        }>("/api/classrooms/mine"),
        apiFetch<{ leaderboard: GlobalLeaderboardRow[] }>(
          "/api/leaderboards/global"
        )
      ]);
      const local = await apiFetch<{
        leaderboard: ClassroomLeaderboardRow[];
      }>(`/api/leaderboards/classroom/${classroom.classroom.class_id}`);
      if (!active) return;
      setClassroomName(classroom.classroom.name);
      setOwnClassId(classroom.classroom.class_id);
      setClassRows(local.leaderboard);
      setGlobalRows(global.leaderboard);
    }
    load().catch(() => {
      if (active) setError("Leaderboards could not be loaded.");
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="student-board-page">
      <header>
        <Link to="/home" className="student-board-brand">
          <Music size={22} aria-hidden="true" /> beatBound
        </Link>
        <Link to="/home" className="student-board-back">
          <ArrowLeft size={18} aria-hidden="true" /> Dashboard
        </Link>
      </header>
      <main>
        <section className="student-board-heading">
          <Trophy size={46} aria-hidden="true" />
          <p>Friendly competition</p>
          <h1>Leaderboards</h1>
          <span>Scores come from quest performance—not random rewards.</span>
        </section>
        {error && <p className="student-board-error">{error}</p>}
        <div className="student-board-grid">
          <Ranking title={classroomName} rows={classRows} />
          <GlobalRanking rows={globalRows} ownClassId={ownClassId} />
        </div>
      </main>
    </div>
  );
}

function Ranking({
  title,
  rows
}: {
  title: string;
  rows: ClassroomLeaderboardRow[];
}) {
  return (
    <section className="student-board-card">
      <h2>{title}</h2>
      <p>Your class</p>
      <ol>
        {rows.map((row) => (
          <li key={row.user_id} data-me={row.is_me}>
            <span className="student-board-rank">
              {row.rank <= 3 ? <Medal size={22} /> : `#${row.rank}`}
            </span>
            <span>
              <strong>{row.display_name}</strong>
              <small>Level {row.level}</small>
            </span>
            <b>{row.total_score} pts</b>
          </li>
        ))}
      </ol>
      {!rows.length && <span>No quest scores yet.</span>}
    </section>
  );
}

function GlobalRanking({
  rows,
  ownClassId
}: {
  rows: GlobalLeaderboardRow[];
  ownClassId: number | null;
}) {
  return (
    <section className="student-board-card">
      <h2>Top classrooms</h2>
      <p>Across beatBound</p>
      <ol>
        {rows.slice(0, 10).map((row) => (
          <li key={row.class_id} data-me={row.class_id === ownClassId}>
            <span className="student-board-rank">#{row.rank}</span>
            <span>
              <strong>{row.name}</strong>
              <small>{Math.round(row.average_accuracy)}% accuracy</small>
            </span>
            <b>{Math.round(row.average_score)} avg</b>
          </li>
        ))}
      </ol>
      {!rows.length && <span>No classroom scores yet.</span>}
    </section>
  );
}
