import type { LucideIcon } from "lucide-react";

export type StatTone = "yellow" | "blue" | "pink" | "green";

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: StatTone;
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  tone
}: StatCardProps) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <Icon
        className="stat-icon"
        size={26}
        strokeWidth={2}
        aria-hidden="true"
      />
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
      </div>
    </div>
  );
}
