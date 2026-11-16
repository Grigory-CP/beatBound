import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  Music,
  Star,
  Target,
  Users,
  type LucideIcon
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { TEACHER_NAV } from "../components/dashboardNav";
import StatCard from "../components/StatCard";
import {
  teacherDashboardMock,
  type ClassroomIcon,
  type TeacherDashboardData
} from "../mocks/dashboard";
import "./Dashboard.css";

const CLASSROOM_ICONS: Record<
  ClassroomIcon,
  { icon: LucideIcon; tone: string }
> = {
  music: { icon: Music, tone: "tone-blue" },
  star: { icon: Star, tone: "tone-yellow" },
  target: { icon: Target, tone: "tone-pink" }
};

function greetingFor(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

interface TeacherDashboardProps {
  data?: TeacherDashboardData;
  now?: Date;
}

export default function TeacherDashboard({
  data = teacherDashboardMock,
  now = new Date()
}: TeacherDashboardProps) {
  const { stats } = data;
  const today = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric"
  });

  return (
    <DashboardLayout
      theme="teacher"
      nav={TEACHER_NAV}
      initials={data.teacherInitials}
    >
      <section className="dash-hero" aria-labelledby="teacher-title">
        <div>
          <p className="dash-eyebrow">{today}</p>
          <h1 id="teacher-title" className="dash-title">
            {greetingFor(now)}, {data.teacherName}
          </h1>
          <p className="dash-subtitle">
            Your classes are moving to the beat. Here’s what needs your
            attention.
          </p>
        </div>
        <Link to="/teacher/reports" className="dash-primary-button">
          Open class report
          <ArrowRight size={20} strokeWidth={2.5} aria-hidden="true" />
        </Link>
      </section>

      <section className="dash-stats" aria-label="Your classes at a glance">
        <StatCard
          label="Active students"
          value={String(stats.activeStudents)}
          icon={Users}
          tone="yellow"
        />
        <StatCard
          label="Avg. practice"
          value={`${stats.avgPracticeMinutes}m`}
          icon={Clock}
          tone="blue"
        />
        <StatCard
          label="Class accuracy"
          value={`${stats.classAccuracy}%`}
          icon={Target}
          tone="pink"
        />
        <StatCard
          label="Lessons done"
          value={String(stats.lessonsDone)}
          icon={Check}
          tone="green"
        />
      </section>

      <section className="dash-panel is-roomy" aria-labelledby="classes-title">
        <div className="dash-panel-head is-split">
          <div>
            <p className="dash-eyebrow is-muted">Your classrooms</p>
            <h2 id="classes-title" className="dash-section-title">
              Keep every learner in rhythm
            </h2>
          </div>
          <Link to="/teacher/classes" className="dash-text-link">
            + Create class
          </Link>
        </div>

        {data.classrooms.length ? (
          <ul className="dash-rows">
            {data.classrooms.map((room) => {
              const { icon: Icon, tone } = CLASSROOM_ICONS[room.icon];
              return (
                <li key={room.id}>
                  <Link to="/teacher/classes" className="dash-row">
                    <span
                      className={`dash-row-icon is-large ${tone}`}
                      aria-hidden="true"
                    >
                      <Icon size={24} />
                    </span>
                    <span className="dash-row-text">
                      <strong>{room.name}</strong>
                      <span>
                        {room.studentCount} students · {room.schedule}
                      </span>
                    </span>
                    <span className="dash-row-metric">
                      <span>Weekly accuracy</span>
                      <strong>{room.weeklyAccuracy}%</strong>
                    </span>
                    <ChevronRight
                      className="dash-row-chevron"
                      size={22}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="dash-empty">
            No classrooms yet. Create one to get started.
          </p>
        )}
      </section>
    </DashboardLayout>
  );
}
