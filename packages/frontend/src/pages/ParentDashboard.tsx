import { Link } from "react-router-dom";
import {
  BookOpen,
  ChevronRight,
  Clock,
  Flame,
  Settings,
  Shield,
  Star,
  Target
} from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { PARENT_NAV } from "../components/dashboardNav";
import Mascot from "../components/Mascot";
import StatCard from "../components/StatCard";
import {
  parentDashboardMock,
  type ParentDashboardData
} from "../mocks/dashboard";
import "./Dashboard.css";

const DAY_INITIAL: Record<string, string> = {
  Mon: "M",
  Tue: "T",
  Wed: "W",
  Thu: "T",
  Fri: "F",
  Sat: "S",
  Sun: "S"
};

const NUMBER_WORDS = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven"
];

interface ParentDashboardProps {
  data?: ParentDashboardData;
}

export default function ParentDashboard({
  data = parentDashboardMock
}: ParentDashboardProps) {
  const { childName, stats, week } = data;
  const practiceDays = week.filter((d) => d.minutes > 0).length;
  const maxMinutes = Math.max(...week.map((d) => d.minutes), 1);

  return (
    <DashboardLayout
      theme="parent"
      nav={PARENT_NAV}
      initials={data.parentInitials}
    >
      <section className="dash-hero is-parent" aria-labelledby="parent-title">
        <div>
          <p className="dash-eyebrow">{childName}’s week</p>
          <h1 id="parent-title" className="dash-title">
            A little star power, just for your kid.
          </h1>
          <p className="dash-subtitle">
            See the wins, support the practice, and keep music joyful.
          </p>
        </div>
        {data.newBadge && (
          <div className="dash-badge">
            <Star size={36} strokeWidth={1.75} aria-hidden="true" />
            <div>
              <p className="dash-badge-label">New badge</p>
              <p className="dash-badge-name">{data.newBadge}</p>
            </div>
          </div>
        )}
      </section>

      <section className="dash-stats" aria-label="This week at a glance">
        <StatCard
          label="Practice"
          value={`${stats.practiceMinutes}m`}
          icon={Clock}
          tone="yellow"
        />
        <StatCard
          label="Accuracy"
          value={`${stats.accuracy}%`}
          icon={Target}
          tone="blue"
        />
        <StatCard
          label="Lessons"
          value={String(stats.lessons)}
          icon={BookOpen}
          tone="pink"
        />
        <StatCard
          label="Streak"
          value={`${stats.streakDays} days`}
          icon={Flame}
          tone="green"
        />
      </section>

      <div className="dash-columns">
        <section className="dash-panel" aria-labelledby="week-title">
          <div className="dash-panel-head">
            <h2 id="week-title">This week’s progress</h2>
            <Link to="/parent/progress" className="dash-text-link">
              Full report
            </Link>
          </div>

          <figure className="week-chart">
            <ol className="week-bars" aria-hidden="true">
              {week.map((d) => (
                <li key={d.day}>
                  <span
                    className={d.minutes > 0 ? "week-bar" : "week-bar is-empty"}
                    style={{
                      height:
                        d.minutes > 0
                          ? `${Math.max(28, (d.minutes / maxMinutes) * 100)}%`
                          : undefined
                    }}
                  />
                  <span className="week-day">
                    {DAY_INITIAL[d.day] ?? d.day}
                  </span>
                </li>
              ))}
            </ol>
            <figcaption className="visually-hidden">
              Practice minutes by day:{" "}
              {week.map((d) => `${d.day} ${d.minutes}`).join(", ")}
            </figcaption>
          </figure>

          <div className="dash-cheer">
            <div className="dash-cheer-mascot">
              <Mascot />
            </div>
            <div>
              <p className="dash-cheer-title">
                Consistency is {childName}’s superpower.
              </p>
              <p className="dash-cheer-text">
                {NUMBER_WORDS[practiceDays] ?? practiceDays} practice{" "}
                {practiceDays === 1 ? "day" : "days"} this week — their best
                yet.
              </p>
            </div>
          </div>
        </section>

        <section className="dash-panel" aria-labelledby="support-title">
          <div className="dash-panel-head">
            <h2 id="support-title">Support their learning</h2>
            <Link
              to="/parent/controls"
              className="dash-icon-button"
              aria-label="Settings"
            >
              <Settings size={22} aria-hidden="true" />
            </Link>
          </div>

          <ul className="dash-rows">
            <li>
              <Link to="/parent/controls" className="dash-row">
                <span className="dash-row-icon tone-yellow" aria-hidden="true">
                  <Clock size={22} />
                </span>
                <span className="dash-row-text">
                  <strong>Practice schedule</strong>
                  <span>{data.practiceSchedule}</span>
                </span>
                <ChevronRight
                  className="dash-row-chevron"
                  size={22}
                  aria-hidden="true"
                />
              </Link>
            </li>
            <li>
              <Link to="/parent/controls" className="dash-row">
                <span className="dash-row-icon tone-green" aria-hidden="true">
                  <Shield size={22} />
                </span>
                <span className="dash-row-text">
                  <strong>Learning controls</strong>
                  <span>Goals, reminders &amp; access</span>
                </span>
                <ChevronRight
                  className="dash-row-chevron"
                  size={22}
                  aria-hidden="true"
                />
              </Link>
            </li>
          </ul>

          <Link to="/parent/controls" className="dash-soft-button">
            Manage {childName}’s settings
          </Link>
        </section>
      </div>
    </DashboardLayout>
  );
}
