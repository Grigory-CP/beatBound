import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Archive,
  BarChart3,
  CheckCircle2,
  Copy,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  Trophy,
  Users
} from "lucide-react";
import { apiFetch } from "../api/client";
import DashboardLayout from "../components/DashboardLayout";
import { TEACHER_NAV } from "../components/dashboardNav";
import StatCard from "../components/StatCard";
import type {
  Classroom,
  ClassroomChallengeStat,
  ClassroomLeaderboardRow,
  ClassroomReportResponse,
  GlobalLeaderboardRow,
  RosterStudent,
  StudentReportResponse
} from "../portals/types";
import { SkeletonRows } from "../components/Skeleton";
import { DAYS_BEFORE_DELETE, deletionInfo } from "../portals/classDeletion";
import { accuracyLabel, lastPlayedLabel } from "../portals/studentStats";
import "./Dashboard.css";
import "./Portal.css";

export type TeacherView = "dashboard" | "classes" | "reports";

// One line under each page title, saying what that page is for.
const TEACHER_SUBTITLES: Record<TeacherView, string> = {
  dashboard: "Your classes at a glance: students, accuracy and battles won.",
  classes:
    "Create classes, share their join codes, and archive the ones you no longer teach.",
  reports: "See who is progressing and who may need a little support."
};

interface ClassData {
  classroom: Classroom;
  report: ClassroomReportResponse | null;
}

export default function TeacherPortal({
  displayName,
  view,
  onLogout
}: {
  displayName: string;
  view: TeacherView;
  onLogout: () => void;
}) {
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [globalLeaderboard, setGlobalLeaderboard] = useState<
    GlobalLeaderboardRow[]
  >([]);
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [classLeaderboard, setClassLeaderboard] = useState<
    ClassroomLeaderboardRow[]
  >([]);
  const [challengeStats, setChallengeStats] = useState<
    ClassroomChallengeStat[]
  >([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [studentReport, setStudentReport] =
    useState<StudentReportResponse | null>(null);
  const [newClassName, setNewClassName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    const response = await apiFetch<{ classrooms: Classroom[] }>(
      "/api/classrooms"
    );
    const rows = await Promise.all(
      response.classrooms.map(async (classroom) => {
        try {
          const report = await apiFetch<ClassroomReportResponse>(
            `/api/reports/classrooms/${classroom.class_id}`
          );
          return { classroom, report };
        } catch {
          return { classroom, report: null };
        }
      })
    );
    setClasses(rows);
    setSelectedClassId(
      (current) => current ?? rows[0]?.classroom.class_id ?? null
    );
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ classrooms: Classroom[] }>("/api/classrooms").then(
        async (response) => {
          const rows = await Promise.all(
            response.classrooms.map(async (classroom) => {
              try {
                const report = await apiFetch<ClassroomReportResponse>(
                  `/api/reports/classrooms/${classroom.class_id}`
                );
                return { classroom, report };
              } catch {
                return { classroom, report: null };
              }
            })
          );
          if (!active) return;
          setClasses(rows);
          setSelectedClassId(rows[0]?.classroom.class_id ?? null);
        }
      ),
      apiFetch<{ leaderboard: GlobalLeaderboardRow[] }>(
        "/api/leaderboards/global"
      ).then((response) => {
        if (active) setGlobalLeaderboard(response.leaderboard);
      })
    ])
      .catch(() => {
        if (active) setError("Your classroom data could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedClassId || view !== "reports") return;
    let active = true;
    Promise.all([
      apiFetch<{ leaderboard: ClassroomLeaderboardRow[] }>(
        `/api/leaderboards/classroom/${selectedClassId}`
      ),
      apiFetch<{ challenges: ClassroomChallengeStat[] }>(
        `/api/reports/classrooms/${selectedClassId}/challenges`
      )
    ])
      .then(([leaderboardResponse, challengeResponse]) => {
        if (!active) return;
        setClassLeaderboard(leaderboardResponse.leaderboard);
        setChallengeStats(challengeResponse.challenges);
        const selectedClass = classes.find(
          (item) => item.classroom.class_id === selectedClassId
        );
        setSelectedStudentId(selectedClass?.report?.students[0]?.user_id ?? "");
      })
      .catch(() => {
        if (active) setError("The classroom leaderboard could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [classes, selectedClassId, view]);

  useEffect(() => {
    if (!selectedStudentId || view !== "reports") return;
    let active = true;
    apiFetch<StudentReportResponse>(
      `/api/reports/students/${selectedStudentId}`
    )
      .then((response) => {
        if (active) setStudentReport(response);
      })
      .catch(() => {
        if (active) setError("The student report could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [selectedStudentId, view]);

  const totals = useMemo(() => {
    const reports = classes.flatMap((entry) =>
      entry.report ? [entry.report] : []
    );
    const students = reports.reduce((sum, item) => sum + item.student_count, 0);
    const battlesWon = reports.reduce(
      (sum, item) => sum + item.report.total_battles_won,
      0
    );
    const accuracy = reports.length
      ? reports.reduce(
          (sum, item) => sum + Number(item.report.average_accuracy),
          0
        ) / reports.length
      : 0;
    return { students, battlesWon, accuracy };
  }, [classes]);

  async function createClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newClassName.trim();
    if (!name) return;
    setSaving(true);
    try {
      await apiFetch("/api/classrooms", {
        method: "POST",
        body: JSON.stringify({ name })
      });
      await loadDashboard();
      setNewClassName("");
      setError(null);
    } catch {
      setError("The classroom could not be created.");
    } finally {
      setSaving(false);
    }
  }

  // Delete an archived class for good (after the card's warning step).
  async function deleteClass(classroom: Classroom) {
    setSaving(true);
    try {
      await apiFetch(`/api/classrooms/${classroom.class_id}`, {
        method: "DELETE"
      });
      await loadDashboard();
      setError(null);
      return true;
    } catch {
      setError("The classroom could not be deleted.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  // Archive (after the card's confirm step) or restore a class. Archiving
  // keeps every student and their progress; only the join code stops working.
  async function setClassActive(classroom: Classroom, isActive: boolean) {
    setSaving(true);
    try {
      await apiFetch(`/api/classrooms/${classroom.class_id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: isActive })
      });
      await loadDashboard();
      setError(null);
      return true;
    } catch {
      setError(
        isActive
          ? "The classroom could not be restored."
          : "The classroom could not be archived."
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout
      theme="teacher"
      nav={TEACHER_NAV}
      displayName={displayName}
      onLogout={onLogout}
    >
      <section className="portal-heading">
        <div>
          <p className="dash-eyebrow">Teacher portal</p>
          <h1 className="dash-title">
            {view === "classes"
              ? "Manage classrooms"
              : view === "reports"
                ? "Progress and leaderboards"
                : `Welcome, ${displayName}`}
          </h1>
          <p className="dash-subtitle">{TEACHER_SUBTITLES[view]}</p>
        </div>
      </section>

      {error && <p className="portal-alert">{error}</p>}
      {loading ? (
        <SkeletonRows rows={3} label="Loading classrooms" />
      ) : view === "classes" ? (
        <TeacherClasses
          classes={classes}
          newClassName={newClassName}
          setNewClassName={setNewClassName}
          onCreate={createClass}
          onSetActive={setClassActive}
          onDelete={deleteClass}
          saving={saving}
        />
      ) : view === "reports" ? (
        <TeacherReports
          classes={classes}
          selectedClassId={selectedClassId}
          setSelectedClassId={setSelectedClassId}
          classLeaderboard={classLeaderboard}
          challengeStats={challengeStats}
          globalLeaderboard={globalLeaderboard}
          selectedStudentId={selectedStudentId}
          setSelectedStudentId={(studentId) => {
            setStudentReport(null);
            setSelectedStudentId(studentId);
          }}
          studentReport={studentReport}
        />
      ) : (
        <TeacherOverview classes={classes} totals={totals} />
      )}
    </DashboardLayout>
  );
}

function TeacherOverview({
  classes,
  totals
}: {
  classes: ClassData[];
  totals: { students: number; battlesWon: number; accuracy: number };
}) {
  return (
    <>
      <section className="dash-stats" aria-label="Your classrooms at a glance">
        <StatCard
          label="Active students"
          value={String(totals.students)}
          icon={Users}
          tone="yellow"
        />
        <StatCard
          label="Class accuracy"
          value={`${Math.round(totals.accuracy)}%`}
          icon={Target}
          tone="blue"
        />
        <StatCard
          label="Battles won"
          value={String(totals.battlesWon)}
          icon={Trophy}
          tone="pink"
        />
        <StatCard
          label="Classrooms"
          value={String(
            classes.filter((item) => item.classroom.is_active).length
          )}
          icon={CheckCircle2}
          tone="green"
        />
      </section>
      <section className="dash-panel is-roomy portal-panel">
        <h2>Your classrooms</h2>
        <ClassCards classes={classes} />
      </section>
    </>
  );
}

function TeacherClasses({
  classes,
  newClassName,
  setNewClassName,
  onCreate,
  onSetActive,
  onDelete,
  saving
}: {
  classes: ClassData[];
  newClassName: string;
  setNewClassName: (name: string) => void;
  onCreate: (event: FormEvent<HTMLFormElement>) => void;
  onSetActive: (classroom: Classroom, isActive: boolean) => Promise<boolean>;
  onDelete: (classroom: Classroom) => Promise<boolean>;
  saving: boolean;
}) {
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  return (
    <>
      <section className="dash-panel portal-create-class">
        <Plus size={28} aria-hidden="true" />
        <div>
          <h2>Create a classroom</h2>
          <p>Students join with the six-character code.</p>
        </div>
        <form onSubmit={onCreate}>
          <input
            value={newClassName}
            onChange={(event) => setNewClassName(event.target.value)}
            placeholder="Classroom name"
            aria-label="Classroom name"
            maxLength={60}
          />
          <button type="submit" disabled={saving || !newClassName.trim()}>
            Create
          </button>
        </form>
      </section>
      <section className="portal-class-grid">
        {classes.map(({ classroom, report }) => (
          <article className="dash-panel portal-class" key={classroom.class_id}>
            <div>
              <span className="portal-code">
                {classroom.class_code}
                <button
                  type="button"
                  aria-label={`Copy code ${classroom.class_code}`}
                  onClick={() =>
                    navigator.clipboard?.writeText(classroom.class_code)
                  }
                >
                  <Copy size={16} aria-hidden="true" />
                </button>
              </span>
              <h2>{classroom.name}</h2>
              <p>
                {report?.student_count ?? 0} students ·{" "}
                {classroom.is_active ? "Active" : "Archived"}
              </p>
            </div>
            {classroom.is_active ? (
              confirmId !== classroom.class_id && (
                <button
                  type="button"
                  className="portal-archive"
                  onClick={() => setConfirmId(classroom.class_id)}
                  disabled={saving}
                >
                  <Archive size={16} aria-hidden="true" /> Archive
                </button>
              )
            ) : (
              <button
                type="button"
                className="portal-archive"
                onClick={() => onSetActive(classroom, true)}
                disabled={saving}
                aria-label={`Restore ${classroom.name}`}
              >
                <RotateCcw size={16} aria-hidden="true" /> Restore
              </button>
            )}
            {classroom.is_active && confirmId === classroom.class_id && (
              <div
                className="portal-archive-confirm"
                role="group"
                aria-label={`Archive ${classroom.name}?`}
              >
                <p>
                  Students keep their progress and can still play; the class
                  code stops working. You can restore it within{" "}
                  {DAYS_BEFORE_DELETE} days; after that it is deleted
                  automatically.
                </p>
                <div>
                  <button
                    type="button"
                    className="portal-small-button is-danger"
                    onClick={async () => {
                      if (await onSetActive(classroom, false)) {
                        setConfirmId(null);
                      }
                    }}
                    disabled={saving}
                  >
                    Archive {classroom.name}
                  </button>
                  <button
                    type="button"
                    className="portal-small-button"
                    onClick={() => setConfirmId(null)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
            {!classroom.is_active && (
              <ArchivedClassActions
                classroom={classroom}
                confirming={deleteId === classroom.class_id}
                onAsk={() => setDeleteId(classroom.class_id)}
                onCancel={() => setDeleteId(null)}
                onDelete={async () => {
                  if (await onDelete(classroom)) setDeleteId(null);
                }}
                saving={saving}
              />
            )}
            {report?.students.length ? (
              <ul className="portal-roster">
                {report.students.map((student) => (
                  <li key={student.user_id}>
                    <span>
                      {student.display_name}
                      {student.needs_help && (
                        <em className="portal-help-flag">Needs help</em>
                      )}
                    </span>
                    <span>
                      {student.current_world
                        ? `World ${student.current_world.level_number}`
                        : student.current_world === null
                          ? "All cleared"
                          : `Level ${student.level}`}
                    </span>
                    <strong>
                      {Math.round(student.average_accuracy ?? 0)}%
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="portal-muted">No students yet.</p>
            )}
          </article>
        ))}
      </section>
    </>
  );
}

function TeacherReports({
  classes,
  selectedClassId,
  setSelectedClassId,
  classLeaderboard,
  challengeStats,
  globalLeaderboard,
  selectedStudentId,
  setSelectedStudentId,
  studentReport
}: {
  classes: ClassData[];
  selectedClassId: number | null;
  setSelectedClassId: (id: number) => void;
  classLeaderboard: ClassroomLeaderboardRow[];
  challengeStats: ClassroomChallengeStat[];
  globalLeaderboard: GlobalLeaderboardRow[];
  selectedStudentId: string;
  setSelectedStudentId: (id: string) => void;
  studentReport: StudentReportResponse | null;
}) {
  const selected = classes.find(
    (item) => item.classroom.class_id === selectedClassId
  );
  return (
    <>
      <label className="portal-select portal-report-select">
        Classroom
        <select
          value={selectedClassId ?? ""}
          onChange={(event) => setSelectedClassId(Number(event.target.value))}
        >
          {classes.map(({ classroom }) => (
            <option key={classroom.class_id} value={classroom.class_id}>
              {classroom.name}
            </option>
          ))}
        </select>
      </label>
      {selected?.report && (
        <section className="dash-stats" aria-label="Selected classroom report">
          <StatCard
            label="Students"
            value={String(selected.report.student_count)}
            icon={Users}
            tone="yellow"
          />
          <StatCard
            label="Accuracy"
            value={`${Math.round(Number(selected.report.report.average_accuracy))}%`}
            icon={Target}
            tone="blue"
          />
          <StatCard
            label="Battles won"
            value={String(selected.report.report.total_battles_won)}
            icon={Trophy}
            tone="pink"
          />
          <StatCard
            label="Average XP"
            value={String(
              Math.round(Number(selected.report.report.average_xp ?? 0))
            )}
            icon={BarChart3}
            tone="green"
          />
        </section>
      )}
      {selected?.report && (
        <StudentStatsTable students={selected.report.students} />
      )}
      <div className="dash-columns portal-leaderboards">
        <LeaderboardTable title="Class leaderboard" rows={classLeaderboard} />
        <GlobalTable rows={globalLeaderboard} />
      </div>
      <div className="dash-columns portal-leaderboards">
        <section className="dash-panel portal-panel">
          <h2>Challenges needing support</h2>
          <p className="portal-muted">Lowest pass rate appears first.</p>
          <ul className="portal-challenge-stats">
            {challengeStats.map((challenge) => (
              <li key={challenge.level_number}>
                <span>{challenge.level_number}</span>
                <div>
                  <strong>{challenge.title}</strong>
                  <small>{challenge.attempts} total attempts</small>
                </div>
                <b>{challenge.pass_rate}% pass</b>
                <em>{Math.round(challenge.average_best_accuracy)}% accuracy</em>
              </li>
            ))}
          </ul>
          {!challengeStats.length && (
            <p className="portal-muted">No quest attempts yet.</p>
          )}
        </section>
        <section className="dash-panel portal-panel">
          <h2>Student report</h2>
          {selected?.report?.students.length ? (
            <>
              <label className="portal-select portal-student-select">
                Student
                <select
                  value={selectedStudentId}
                  onChange={(event) => setSelectedStudentId(event.target.value)}
                >
                  {selected.report.students.map((student) => (
                    <option key={student.user_id} value={student.user_id}>
                      {student.display_name}
                    </option>
                  ))}
                </select>
              </label>
              {studentReport ? (
                <>
                  <div className="portal-student-totals">
                    {studentReport.student && (
                      <span>
                        Level {studentReport.student.level} ·{" "}
                        {studentReport.student.xp} XP
                      </span>
                    )}
                    <span>
                      {Math.round(studentReport.report.average_accuracy)}%
                      accuracy
                    </span>
                    <span>{studentReport.report.battles_won} wins</span>
                  </div>
                  <ul className="portal-student-levels">
                    {studentReport.levels.map((level) => (
                      <li key={level.level_number}>
                        <span>
                          {level.completed ? "✓" : level.level_number}
                        </span>
                        <strong>{level.title}</strong>
                        <b>{Math.round(level.best_accuracy)}%</b>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <SkeletonRows rows={3} label="Loading student report" />
              )}
            </>
          ) : (
            <p className="portal-muted">No students in this classroom.</p>
          )}
        </section>
      </div>
    </>
  );
}

function ClassCards({ classes }: { classes: ClassData[] }) {
  if (!classes.length)
    return <p className="portal-muted">No classrooms yet.</p>;
  return (
    <ul className="portal-card-list">
      {classes.map(({ classroom, report }) => (
        <li key={classroom.class_id}>
          <span>{classroom.class_code}</span>
          <div>
            <strong>{classroom.name}</strong>
            <small>
              {report?.student_count ?? 0} students
              {!classroom.is_active && " · Archived"}
            </small>
          </div>
          <b>{Math.round(Number(report?.report.average_accuracy ?? 0))}%</b>
        </li>
      ))}
    </ul>
  );
}

function LeaderboardTable({
  title,
  rows
}: {
  title: string;
  rows: ClassroomLeaderboardRow[];
}) {
  return (
    <section className="dash-panel portal-panel">
      <h2>{title}</h2>
      <ol className="portal-ranking">
        {rows.map((row) => (
          <li key={row.user_id}>
            <b>#{row.rank}</b>
            <span>{row.display_name}</span>
            <strong>{row.xp} XP</strong>
          </li>
        ))}
      </ol>
      {!rows.length && <p className="portal-muted">No scores yet.</p>}
    </section>
  );
}

function GlobalTable({ rows }: { rows: GlobalLeaderboardRow[] }) {
  return (
    <section className="dash-panel portal-panel">
      <h2>Global classrooms</h2>
      <ol className="portal-ranking">
        {rows.slice(0, 10).map((row) => (
          <li key={row.class_id}>
            <b>#{row.rank}</b>
            <span>{row.name}</span>
            <strong>{row.average_xp} avg XP</strong>
          </li>
        ))}
      </ol>
      {!rows.length && <p className="portal-muted">No scores yet.</p>}
    </section>
  );
}

// Under an archived class: when it will be deleted automatically, and a
// Delete button with a warning step (deleting can't be undone).
function ArchivedClassActions({
  classroom,
  confirming,
  onAsk,
  onCancel,
  onDelete,
  saving
}: {
  classroom: Classroom;
  confirming: boolean;
  onAsk: () => void;
  onCancel: () => void;
  onDelete: () => void;
  saving: boolean;
}) {
  const deletion = deletionInfo(classroom.archived_at);
  return (
    <div className="portal-archived-note">
      <p>
        {deletion
          ? `Deleted automatically on ${deletion.date} (${
              deletion.daysLeft === 1 ? "1 day" : `${deletion.daysLeft} days`
            } left) unless you restore it.`
          : `Deleted automatically ${DAYS_BEFORE_DELETE} days after archiving unless you restore it.`}
      </p>
      {confirming ? (
        <div
          className="portal-archive-confirm is-warning"
          role="group"
          aria-label={`Delete ${classroom.name}?`}
        >
          <p>
            <strong>This can't be undone.</strong> Students keep their XP and
            worlds, but they will no longer see {classroom.name}, its teacher or
            its class leaderboard, and its class report is deleted. They can
            join a new class with a code.
          </p>
          <div>
            <button
              type="button"
              className="portal-small-button is-danger"
              onClick={onDelete}
              disabled={saving}
            >
              Delete {classroom.name} for good
            </button>
            <button
              type="button"
              className="portal-small-button"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="portal-small-button"
          onClick={onAsk}
          disabled={saving}
        >
          <Trash2 size={16} aria-hidden="true" /> Delete class
        </button>
      )}
    </div>
  );
}

// Reports: one row per student with where they are and how they practice.
function StudentStatsTable({ students }: { students: RosterStudent[] }) {
  const needHelp = students.filter((student) => student.needs_help).length;
  return (
    <section className="dash-panel portal-panel portal-student-stats">
      <div className="dash-panel-head">
        <h2>Students at a glance</h2>
        <p className="portal-muted">
          {needHelp
            ? `${needHelp} ${needHelp === 1 ? "student needs" : "students need"} help: 3 or more tries on their current world.`
            : "Nobody is stuck: no one has 3 or more tries on their current world."}
        </p>
      </div>
      {students.length ? (
        <div className="portal-table-scroll">
          <table className="portal-table">
            <thead>
              <tr>
                <th scope="col">Student</th>
                <th scope="col">Current world</th>
                <th scope="col">Last played</th>
                <th scope="col">This week</th>
                <th scope="col">Pitch</th>
                <th scope="col">Rhythm</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.user_id}>
                  <th scope="row">
                    {student.display_name}
                    {student.needs_help && (
                      <em className="portal-help-flag">Needs help</em>
                    )}
                  </th>
                  <td>
                    {student.current_world
                      ? `${student.current_world.level_number}. ${student.current_world.title}`
                      : "All worlds cleared"}
                    {student.needs_help && (
                      <small> ({student.current_world_attempts} tries)</small>
                    )}
                  </td>
                  <td>{lastPlayedLabel(student.last_played_at)}</td>
                  <td>{student.minutes_this_week ?? 0} min</td>
                  <td>{accuracyLabel(student.pitch_accuracy)}</td>
                  <td>{accuracyLabel(student.rhythm_accuracy)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="portal-muted">No students in this class yet.</p>
      )}
    </section>
  );
}
