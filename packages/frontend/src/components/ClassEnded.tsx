import { useState, type FormEvent } from "react";
import { ApiError, apiFetch } from "../api/client";
import { deletionInfo } from "../portals/classDeletion";

/**
 * The student's class as GET/PATCH /api/classrooms/mine return it. After the
 * class was deleted, the class fields are null and only the parent code is set.
 */
export interface MyClassroom {
  class_id: number | null;
  name: string | null;
  teacher_name: string | null;
  is_active?: boolean;
  archived_at?: string | null;
  parent_link_code: string;
}

// Shown on the student dashboard when the teacher archived or deleted the
// class: the student keeps playing, and can join a new class with its code
// (PATCH /api/classrooms/mine). Their XP and progress move with them.
export default function ClassEnded({
  classroom,
  onJoined
}: {
  classroom: MyClassroom;
  onJoined: (classroom: MyClassroom) => void;
}) {
  const deleted = classroom.class_id === null;
  const deletion = deletionInfo(classroom.archived_at);
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const classCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(classCode)) {
      setError("Class codes are 6 letters and numbers.");
      return;
    }
    setSaving(true);
    try {
      const response = await apiFetch<{ classroom: MyClassroom }>(
        "/api/classrooms/mine",
        { method: "PATCH", body: JSON.stringify({ class_code: classCode }) }
      );
      setError(null);
      onJoined(response.classroom);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "invalid_class_code"
          ? "That class code doesn't work. Check it with your teacher."
          : "Something went wrong. Try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="sh-class-ended">
      {deleted ? (
        <p>
          <strong>Your teacher deleted your class.</strong> Your XP and worlds
          are safe. Ask your new teacher for a class code.
        </p>
      ) : (
        <p>
          <strong>Your class has ended.</strong> Your progress is safe.
          {deletion
            ? ` On ${deletion.date} this class disappears from your dashboard.`
            : ""}{" "}
          Ask your new teacher for a class code.
        </p>
      )}
      <form onSubmit={join}>
        <label htmlFor="sh-new-class-code">New class code</label>
        <div>
          <input
            id="sh-new-class-code"
            className="field-input"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder="6-character code"
            maxLength={6}
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "sh-new-class-error" : undefined}
          />
          <button type="submit" className="sh-button-primary" disabled={saving}>
            {saving ? "Joining…" : "Join class"}
          </button>
        </div>
        {error && (
          <p
            id="sh-new-class-error"
            className="sh-class-ended-error"
            role="alert"
          >
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
