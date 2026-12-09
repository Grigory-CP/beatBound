import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BookOpenCheck,
  Clock3,
  Link2,
  Settings,
  Target,
  Trophy,
  UserRound,
  Users
} from "lucide-react";
import { apiFetch } from "../api/client";
import DashboardLayout from "../components/DashboardLayout";
import { PARENT_NAV } from "../components/dashboardNav";
import StatCard from "../components/StatCard";
import type {
  ChildSummary,
  GameSettings,
  StudentReportResponse
} from "../portals/types";
import { SkeletonRows } from "../components/Skeleton";
import "./Dashboard.css";
import "./Portal.css";

export type ParentView = "dashboard" | "progress" | "controls";

export default function ParentPortal({
  displayName,
  view,
  onLogout
}: {
  displayName: string;
  view: ParentView;
  onLogout: () => void;
}) {
  const [children, setChildren] = useState<ChildSummary[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [report, setReport] = useState<StudentReportResponse | null>(null);
  const [settings, setSettings] = useState<GameSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [linkCode, setLinkCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadChildren(preferredId?: string) {
    const response = await apiFetch<{ children: ChildSummary[] }>(
      "/api/parents/children"
    );
    setChildren(response.children);
    const nextId =
      preferredId &&
      response.children.some((child) => child.user_id === preferredId)
        ? preferredId
        : (response.children[0]?.user_id ?? "");
    setSelectedId(nextId);
    return nextId;
  }

  useEffect(() => {
    let active = true;
    apiFetch<{ children: ChildSummary[] }>("/api/parents/children")
      .then((response) => {
        if (!active) return;
        setChildren(response.children);
        setSelectedId(response.children[0]?.user_id ?? "");
      })
      .catch(() => {
        if (active) setError("Your children could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    Promise.all([
      apiFetch<StudentReportResponse>(
        `/api/parents/children/${selectedId}/report`
      ),
      apiFetch<{ settings: GameSettings }>(
        `/api/parents/children/${selectedId}/settings`
      )
    ])
      .then(([reportResponse, settingsResponse]) => {
        if (!active) return;
        setReport(reportResponse);
        setSettings(settingsResponse.settings);
        setError(null);
      })
      .catch(() => {
        if (active) setError("This child's progress could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const selectedChild = useMemo(
    () => children.find((child) => child.user_id === selectedId) ?? null,
    [children, selectedId]
  );

  async function linkChild(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = linkCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(code)) {
      setError("Enter the child's 8-character parent code.");
      return;
    }
    setSaving(true);
    try {
      const response = await apiFetch<{ child: ChildSummary }>(
        "/api/parents/link",
        { method: "POST", body: JSON.stringify({ code }) }
      );
      const nextId = await loadChildren(response.child.user_id);
      if (nextId !== selectedId) {
        setReport(null);
        setSettings(null);
      }
      setLinkCode("");
      setError(null);
      setNotice(`${response.child.display_name} is linked.`);
    } catch {
      setError("That parent code could not be linked.");
    } finally {
      setSaving(false);
    }
  }

  // Removes the link only; the child's progress is kept. If the shown child
  // was unlinked, the next child is shown, or the empty state if none is left.
  async function unlinkChild(child: ChildSummary) {
    setSaving(true);
    try {
      await apiFetch(`/api/parents/children/${child.user_id}`, {
        method: "DELETE"
      });
      const keepId = child.user_id === selectedId ? undefined : selectedId;
      const nextId = await loadChildren(keepId);
      if (nextId !== selectedId) {
        setReport(null);
        setSettings(null);
      }
      setError(null);
      setNotice(`${child.display_name} is no longer linked.`);
      return true;
    } catch {
      setError(`${child.display_name} could not be unlinked.`);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings || !selectedChild) return;
    setSaving(true);
    try {
      const response = await apiFetch<{ settings: GameSettings }>(
        "/api/parents/settings",
        {
          method: "PATCH",
          body: JSON.stringify({
            student_id: selectedChild.user_id,
            daily_time_limit_min: settings.daily_time_limit_min
          })
        }
      );
      setSettings(response.settings);
      setError(null);
    } catch {
      setError("The controls could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout
      theme="parent"
      nav={PARENT_NAV}
      displayName={displayName}
      onLogout={onLogout}
    >
      <section className="portal-heading">
        <div>
          <p className="dash-eyebrow">Parent portal</p>
          <h1 className="dash-title">
            {view === "controls"
              ? "Healthy practice controls"
              : view === "progress"
                ? "Quest progress"
                : `Welcome, ${displayName.split(/\s+/)[0]}`}
          </h1>
          <p className="dash-subtitle">
            Support progress without turning practice into pressure.
          </p>
        </div>
        {children.length > 1 && (
          <label className="portal-select">
            Child
            <select
              value={selectedId}
              onChange={(event) => {
                setReport(null);
                setSettings(null);
                setSelectedId(event.target.value);
              }}
            >
              {children.map((child) => (
                <option key={child.user_id} value={child.user_id}>
                  {child.display_name}
                </option>
              ))}
            </select>
          </label>
        )}
      </section>

      {error && <p className="portal-alert">{error}</p>}
      {notice && !error && (
        <p className="portal-notice" role="status">
          {notice}
        </p>
      )}

      {!loading && !selectedChild ? (
        <section className="portal-empty">
          <Link2 size={42} aria-hidden="true" />
          <h2>Link your child</h2>
          <p>Ask them for the parent code shown in their student account.</p>
          <form onSubmit={linkChild}>
            <input
              value={linkCode}
              onChange={(event) =>
                setLinkCode(event.target.value.toUpperCase())
              }
              placeholder="8-character code"
              aria-label="Parent link code"
              maxLength={8}
            />
            <button type="submit" disabled={saving}>
              {saving ? "Linking…" : "Link child"}
            </button>
          </form>
        </section>
      ) : loading && !report ? (
        <SkeletonRows rows={3} label="Loading progress" />
      ) : selectedChild && report && settings ? (
        view === "controls" ? (
          <ParentControls
            child={selectedChild}
            settings={settings}
            setSettings={setSettings}
            onSubmit={saveSettings}
            saving={saving}
          />
        ) : view === "progress" ? (
          <ParentProgress child={selectedChild} report={report} />
        ) : (
          <ParentOverview
            child={selectedChild}
            report={report}
            settings={settings}
          />
        )
      ) : null}

      {!loading && children.length > 0 && view !== "progress" && (
        <ParentChildren
          childList={children}
          linkCode={linkCode}
          setLinkCode={setLinkCode}
          onLink={linkChild}
          onUnlink={unlinkChild}
          saving={saving}
        />
      )}
    </DashboardLayout>
  );
}

function ParentOverview({
  child,
  report,
  settings
}: {
  child: ChildSummary;
  report: StudentReportResponse;
  settings: GameSettings;
}) {
  const completed = report.levels.filter((level) => level.completed).length;
  return (
    <>
      <section
        className="dash-stats"
        aria-label={`${child.display_name}'s progress`}
      >
        <StatCard
          label="XP"
          value={String(child.xp)}
          icon={Trophy}
          tone="yellow"
        />
        <StatCard
          label="Accuracy"
          value={`${Math.round(report.report.average_accuracy)}%`}
          icon={Target}
          tone="blue"
        />
        <StatCard
          label="Worlds cleared"
          value={`${completed} / 6`}
          icon={BookOpenCheck}
          tone="pink"
        />
        <StatCard
          label="Battles won"
          value={String(report.report.battles_won)}
          icon={Trophy}
          tone="green"
        />
      </section>
      <div className="dash-columns">
        <section className="dash-panel portal-panel">
          <h2>{child.display_name}'s latest quests</h2>
          <ProgressList levels={report.levels.slice(-4).reverse()} />
        </section>
        <section className="dash-panel portal-panel">
          <Settings size={28} aria-hidden="true" />
          <h2>Daily practice limit</h2>
          <p>
            {settings.daily_time_limit_min
              ? `${settings.daily_time_limit_min} minutes per day`
              : "No daily limit set"}
          </p>
          <p className="portal-muted">
            The next battle is blocked once the daily limit is reached.
          </p>
        </section>
      </div>
    </>
  );
}

function ParentProgress({
  child,
  report
}: {
  child: ChildSummary;
  report: StudentReportResponse;
}) {
  return (
    <section className="dash-panel is-roomy portal-panel">
      <div className="dash-panel-head">
        <div>
          <p className="dash-eyebrow is-muted">{child.display_name}</p>
          <h2>All quest attempts</h2>
        </div>
        <strong>{report.report.total_score} total points</strong>
      </div>
      <ProgressList levels={report.levels} />
      {report.struggling.length > 0 && (
        <div className="portal-support-note">
          <strong>May need support:</strong>{" "}
          {report.struggling.map((level) => level.title).join(", ")}
        </div>
      )}
    </section>
  );
}

function ProgressList({ levels }: { levels: StudentReportResponse["levels"] }) {
  if (!levels.length)
    return <p className="portal-muted">No quests attempted yet.</p>;
  return (
    <ul className="portal-progress-list">
      {levels.map((level) => (
        <li key={level.level_number}>
          <span className={level.completed ? "is-complete" : ""}>
            {level.level_number}
          </span>
          <div>
            <strong>{level.title}</strong>
            <small>
              {level.attempts} {level.attempts === 1 ? "attempt" : "attempts"}
            </small>
          </div>
          <b>{Math.round(level.best_accuracy)}%</b>
        </li>
      ))}
    </ul>
  );
}

function ParentControls({
  child,
  settings,
  setSettings,
  onSubmit,
  saving
}: {
  child: ChildSummary;
  settings: GameSettings;
  setSettings: (settings: GameSettings) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
}) {
  return (
    <section className="dash-panel is-roomy portal-panel portal-controls">
      <Clock3 size={36} aria-hidden="true" />
      <h2>{child.display_name}'s daily limit</h2>
      <p>
        Keep sessions age-appropriate. A battle already in progress can finish;
        another cannot start after the limit is reached.
      </p>
      <form onSubmit={onSubmit}>
        <label>
          Minutes per day
          <select
            value={settings.daily_time_limit_min ?? ""}
            onChange={(event) =>
              setSettings({
                ...settings,
                daily_time_limit_min: event.target.value
                  ? Number(event.target.value)
                  : null
              })
            }
          >
            <option value="">No limit</option>
            <option value="10">10 minutes</option>
            <option value="15">15 minutes</option>
            <option value="20">20 minutes</option>
            <option value="30">30 minutes</option>
            <option value="45">45 minutes</option>
            <option value="60">60 minutes</option>
          </select>
        </label>
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save controls"}
        </button>
      </form>
    </section>
  );
}

// Every linked child, each with an Unlink button that asks first, and a form
// to link another child with their parent code.
function ParentChildren({
  childList,
  linkCode,
  setLinkCode,
  onLink,
  onUnlink,
  saving
}: {
  childList: ChildSummary[];
  linkCode: string;
  setLinkCode: (code: string) => void;
  onLink: (event: FormEvent<HTMLFormElement>) => void;
  onUnlink: (child: ChildSummary) => Promise<boolean>;
  saving: boolean;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  return (
    <section
      className="dash-panel portal-panel portal-children"
      aria-labelledby="parent-children-title"
    >
      <Users size={28} aria-hidden="true" />
      <h2 id="parent-children-title">Your children</h2>
      <ul className="portal-card-list">
        {childList.map((child) => (
          <li key={child.user_id}>
            <UserRound size={22} aria-hidden="true" />
            <div>
              <strong>{child.display_name}</strong>
              <small>
                Level {child.level ?? 1} · {child.xp ?? 0} XP
              </small>
            </div>
            {confirmId !== child.user_id && (
              <button
                type="button"
                className="portal-small-button"
                onClick={() => setConfirmId(child.user_id)}
                disabled={saving}
              >
                Unlink
              </button>
            )}
            {confirmId === child.user_id && (
              <div
                className="portal-unlink-confirm"
                role="group"
                aria-label={`Unlink ${child.display_name}?`}
              >
                <p>
                  {child.display_name} will no longer be shown here. Their
                  progress is kept, and you can link again with their code. If
                  no other parent is linked, their daily limit is removed.
                </p>
                <div>
                  <button
                    type="button"
                    className="portal-small-button is-danger"
                    onClick={async () => {
                      if (await onUnlink(child)) setConfirmId(null);
                    }}
                    disabled={saving}
                  >
                    {saving ? "Unlinking…" : `Unlink ${child.display_name}`}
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
          </li>
        ))}
      </ul>
      <form className="portal-link-form" onSubmit={onLink}>
        <label htmlFor="parent-add-child">Add another child</label>
        <div>
          <input
            id="parent-add-child"
            value={linkCode}
            onChange={(event) => setLinkCode(event.target.value.toUpperCase())}
            placeholder="8-character code"
            maxLength={8}
          />
          <button type="submit" disabled={saving}>
            {saving ? "Linking…" : "Link child"}
          </button>
        </div>
        <small>
          Ask them for the parent code shown in their student account.
        </small>
      </form>
    </section>
  );
}
