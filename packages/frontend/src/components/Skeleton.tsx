import type { CSSProperties } from "react";
import "./Skeleton.css";

interface SkeletonProps {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  radius?: CSSProperties["borderRadius"];
  className?: string;
}

/** A gray shimmering placeholder shown while data loads. */
export default function Skeleton({
  width = "100%",
  height = 16,
  radius = 8,
  className
}: SkeletonProps) {
  return (
    <span
      className={className ? `skeleton ${className}` : "skeleton"}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

/** Placeholder rows for a list (leaderboards, rosters, reports). */
export function SkeletonRows({
  rows = 4,
  label = "Loading"
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <div className="skeleton-rows" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <div className="skeleton-row" key={index}>
          <Skeleton width={36} height={36} radius="50%" />
          <span>
            <Skeleton width={`${60 - (index % 3) * 12}%`} height={14} />
            <Skeleton width="30%" height={11} />
          </span>
          <Skeleton width={56} height={18} />
        </div>
      ))}
    </div>
  );
}
