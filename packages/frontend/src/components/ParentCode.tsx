import { useState } from "react";
import { Copy, Users } from "lucide-react";
import Skeleton from "./Skeleton";
import "./ParentCode.css";

/**
 * The student's parent link code, with how to use it: a parent signs up as
 * a Parent on the start page and enters this code to follow the student's
 * progress. Shown on the dashboard and in the first-signup tutorial.
 */
export default function ParentCode({
  code,
  loading = false
}: {
  code: string | null;
  loading?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!code) return;
    try {
      await navigator.clipboard?.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Copy is a convenience; the code stays on screen.
    }
  }

  return (
    <div className="parent-code">
      <span className="parent-code-icon" aria-hidden="true">
        <Users size={24} />
      </span>
      <div className="parent-code-text">
        <p>
          Give this code to a parent or guardian. They choose{" "}
          <strong>Parent</strong> on the start page, sign up, and enter it to
          follow your progress.
        </p>
        <div className="parent-code-row">
          {loading ? (
            <Skeleton width={150} height={34} />
          ) : code ? (
            <>
              <strong className="parent-code-value" aria-label="Parent code">
                {code}
              </strong>
              <button type="button" onClick={() => void copy()}>
                <Copy size={16} aria-hidden="true" />
                {copied ? "Copied!" : "Copy code"}
              </button>
            </>
          ) : (
            <span className="parent-code-missing">
              Your code appears once you join a class.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
