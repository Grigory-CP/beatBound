/** Archived classes are deleted automatically this many days after archiving. */
export const DAYS_BEFORE_DELETE = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * When an archived class will be deleted, from its `archived_at` time:
 * the date (e.g. "Jan 8, 2027") and the whole days left (at least 0).
 * Null when the class isn't archived or the time is unknown.
 */
export function deletionInfo(
  archivedAt: string | null | undefined,
  now: Date = new Date()
) {
  if (!archivedAt) return null;
  const archived = new Date(archivedAt);
  if (Number.isNaN(archived.getTime())) return null;
  const deleteOn = new Date(archived.getTime() + DAYS_BEFORE_DELETE * DAY_MS);
  const daysLeft = Math.max(
    0,
    Math.ceil((deleteOn.getTime() - now.getTime()) / DAY_MS)
  );
  return {
    date: deleteOn.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    }),
    daysLeft
  };
}
