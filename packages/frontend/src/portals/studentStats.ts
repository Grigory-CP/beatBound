/**
 * "Today", "Yesterday", "3 days ago" or "Never" for a student's last play
 * time, counted in calendar days on this device.
 */
export function lastPlayedLabel(
  iso: string | null | undefined,
  now: Date = new Date()
) {
  if (!iso) return "Never";
  const played = new Date(iso);
  if (Number.isNaN(played.getTime())) return "Never";
  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round(
    (startOfDay(now) - startOfDay(played)) / (24 * 60 * 60 * 1000)
  );
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

/** "82%" or "–" when that kind of world hasn't been played. */
export function accuracyLabel(value: number | null | undefined) {
  return value === null || value === undefined ? "–" : `${Math.round(value)}%`;
}
