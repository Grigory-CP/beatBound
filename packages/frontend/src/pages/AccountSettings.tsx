import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Clock3, KeyRound, ShieldAlert, UserRound } from "lucide-react";
import { ApiError, apiFetch } from "../api/client";
import { AppFooter } from "../components/AppHeader";
import DashboardLayout from "../components/DashboardLayout";
import { PARENT_NAV, TEACHER_NAV } from "../components/dashboardNav";
import { SkeletonRows } from "../components/Skeleton";
import StudentHeader from "../components/StudentHeader";
import "../components/DashboardLayout.css";
import "./Dashboard.css";
import "./Portal.css";
import "./AccountSettings.css";

/** GET /api/account */
export interface Account {
  role: string;
  display_name: string;
  /** Teachers and parents: the email they log in with. */
  email?: string;
  /** Students: the username they log in with, and today's practice time. */
  username?: string;
  daily_time_limit_min?: number | null;
  minutes_played_today?: number;
}

// Server error codes → what the form says.
function errorText(error: unknown) {
  if (!(error instanceof ApiError)) return "Something went wrong. Try again.";
  switch (error.code) {
    case "wrong_password":
      return "Your current password is wrong.";
    case "weak_password":
      return "The new password needs at least 8 characters.";
    case "username_taken":
      return "That username is taken. Try another one.";
    case "account_exists":
      return "Another account already uses that email.";
    case "invalid_email":
    case "invalid_username":
      return error.message;
    default:
      return "Something went wrong. Try again.";
  }
}

/**
 * Settings for every role (/home/settings): change the login (email for
 * teachers and parents, username for students) and the password. Students
 * also see today's practice limit, with extra notes to ask for help.
 */
export default function AccountSettings({
  role,
  displayName,
  onLogout
}: {
  role: string;
  displayName: string;
  onLogout: () => void;
}) {
  const student = role.toUpperCase() === "STUDENT";
  const body = <SettingsBody student={student} />;

  if (student) {
    return (
      <div className="dash theme-student settings-page">
        <StudentHeader displayName={displayName} onLogout={onLogout} />
        <main className="dash-container dash-main">{body}</main>
        <AppFooter onLogout={onLogout} />
      </div>
    );
  }
  const teacher = role.toUpperCase() === "TEACHER";
  return (
    <DashboardLayout
      theme={teacher ? "teacher" : "parent"}
      nav={teacher ? TEACHER_NAV : PARENT_NAV}
      displayName={displayName}
      onLogout={onLogout}
    >
      {body}
    </DashboardLayout>
  );
}

function SettingsBody({ student }: { student: boolean }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ account: Account }>("/api/account")
      .then((response) => {
        if (active) setAccount(response.account);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className="portal-heading">
        <div>
          <p className="dash-eyebrow">Settings</p>
          <h1 className="dash-title">Your account</h1>
          <p className="dash-subtitle">
            {student
              ? "Change how you log in and check today's practice time."
              : "Change the email and password you log in with."}
          </p>
        </div>
      </section>

      {student && (
        <p className="settings-warning" role="note">
          <ShieldAlert size={22} aria-hidden="true" />
          <span>
            <strong>Ask for help if you need it.</strong> A parent or your
            teacher can help you change your login. Write down your new username
            or password before you save, so you can still log in.
          </span>
        </p>
      )}

      {loadError && (
        <p className="portal-alert">Your account could not be loaded.</p>
      )}
      {!account && !loadError ? (
        <SkeletonRows rows={3} label="Loading your account" />
      ) : account ? (
        <div className="settings-grid">
          {student && <PracticeToday account={account} />}
          {student ? (
            <UsernameForm
              current={account.username ?? ""}
              onSaved={(username) => setAccount({ ...account, username })}
            />
          ) : (
            <EmailForm
              current={account.email ?? ""}
              onSaved={(email) => setAccount({ ...account, email })}
            />
          )}
          <PasswordForm student={student} />
        </div>
      ) : null}
    </>
  );
}

function PracticeToday({ account }: { account: Account }) {
  const limit = account.daily_time_limit_min ?? null;
  const played = account.minutes_played_today ?? 0;
  return (
    <SettingsCard
      icon={<Clock3 size={28} aria-hidden="true" />}
      title="Today's practice"
    >
      {limit === null ? (
        <p>
          <strong>No daily limit.</strong> You've played {played} minutes today.
          A parent can set a limit from their own beatBound account.
        </p>
      ) : (
        <p>
          <strong>
            {Math.max(0, limit - played)} of {limit} minutes left today.
          </strong>{" "}
          You've played {played} minutes. Your parent set this limit; when it
          runs out, you can't start a new battle until tomorrow.
        </p>
      )}
    </SettingsCard>
  );
}

function SettingsCard({
  icon,
  title,
  children
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  const id = `settings-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section className="dash-panel settings-card" aria-labelledby={id}>
      {icon}
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

function Status({
  error,
  saved
}: {
  error: string | null;
  saved: string | null;
}) {
  if (error) {
    return (
      <p className="settings-error" role="alert">
        {error}
      </p>
    );
  }
  if (saved) {
    return (
      <p className="settings-saved" role="status">
        {saved}
      </p>
    );
  }
  return null;
}

function useSave() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  async function run(action: () => Promise<string>) {
    setSaving(true);
    setError(null);
    setSaved(null);
    try {
      setSaved(await action());
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }
  return { saving, error, saved, setError, run };
}

function EmailForm({
  current,
  onSaved
}: {
  current: string;
  onSaved: (email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { saving, error, saved, run } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const response = await apiFetch<{ email: string }>("/api/account/email", {
        method: "PATCH",
        body: JSON.stringify({ email, current_password: password })
      });
      onSaved(response.email);
      setEmail("");
      setPassword("");
      return `Saved. Log in with ${response.email} from now on.`;
    });
  }

  return (
    <SettingsCard
      icon={<UserRound size={28} aria-hidden="true" />}
      title="Email"
    >
      <p>
        You log in with <strong>{current}</strong>.
      </p>
      <form className="settings-form" onSubmit={submit}>
        <label>
          New email
          <input
            className="field-input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label>
          Current password
          <input
            className="field-input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Change email"}
        </button>
        <Status error={error} saved={saved} />
      </form>
    </SettingsCard>
  );
}

function UsernameForm({
  current,
  onSaved
}: {
  current: string;
  onSaved: (username: string) => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { saving, error, saved, setError, run } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(next)) {
      setError("Usernames are 3-20 letters, numbers or _.");
      return;
    }
    void run(async () => {
      const response = await apiFetch<{ username: string }>(
        "/api/account/username",
        {
          method: "PATCH",
          body: JSON.stringify({ username: next, current_password: password })
        }
      );
      onSaved(response.username);
      setUsername("");
      setPassword("");
      return `Saved. Your new username is ${response.username}. Use it next time you log in.`;
    });
  }

  return (
    <SettingsCard
      icon={<UserRound size={28} aria-hidden="true" />}
      title="Username"
    >
      <p>
        You log in as <strong>{current}</strong>. Your username is how you log
        in, so if you change it, use the new one next time. Not sure? Ask your
        teacher or a parent first.
      </p>
      <form className="settings-form" onSubmit={submit}>
        <label>
          New username
          <input
            className="field-input"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={20}
            required
          />
        </label>
        <label>
          Current password
          <input
            className="field-input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Change username"}
        </button>
        <Status error={error} saved={saved} />
      </form>
    </SettingsCard>
  );
}

function PasswordForm({ student }: { student: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const { saving, error, saved, setError, run } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (next.length < 8) {
      setError("The new password needs at least 8 characters.");
      return;
    }
    if (next !== repeat) {
      setError("The two new passwords don't match.");
      return;
    }
    void run(async () => {
      await apiFetch("/api/account/password", {
        method: "PATCH",
        body: JSON.stringify({ current_password: current, new_password: next })
      });
      setCurrent("");
      setNext("");
      setRepeat("");
      return "Saved. Use your new password next time you log in.";
    });
  }

  return (
    <SettingsCard
      icon={<KeyRound size={28} aria-hidden="true" />}
      title="Password"
    >
      <p>
        {student
          ? "Pick a password you will remember and keep it secret. If you forget it, ask your teacher for help."
          : "At least 8 characters. You stay logged in on this device."}
      </p>
      <form className="settings-form" onSubmit={submit}>
        <label>
          Current password
          <input
            className="field-input"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            required
          />
        </label>
        <label>
          New password
          <input
            className="field-input"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(event) => setNext(event.target.value)}
            required
          />
        </label>
        <label>
          Repeat new password
          <input
            className="field-input"
            type="password"
            autoComplete="new-password"
            value={repeat}
            onChange={(event) => setRepeat(event.target.value)}
            required
          />
        </label>
        <button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Change password"}
        </button>
        <Status error={error} saved={saved} />
      </form>
    </SettingsCard>
  );
}
