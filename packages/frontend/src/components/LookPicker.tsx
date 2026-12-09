import { useEffect, useState } from "react";
import { Lock, X } from "lucide-react";
import { apiFetch } from "../api/client";
import { playSfx } from "../audio/sfx";
import { AVATARS, TITLES } from "../game/cosmetics";
import Sprite from "./Sprite";
import "./LookPicker.css";

export interface Look {
  avatar: string;
  title: string;
}

interface LookPickerProps {
  level: number;
  current: Look;
  onClose: () => void;
  onSaved: (look: Look) => void;
}

/** Pick an unlocked avatar and leaderboard title (XP unlocks). */
export default function LookPicker({
  level,
  current,
  onClose,
  onSaved
}: LookPickerProps) {
  const [avatar, setAvatar] = useState(current.avatar);
  const [title, setTitle] = useState(current.title);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const response = await apiFetch<{ character: Look }>(
        "/api/characters/me",
        { method: "PATCH", body: JSON.stringify({ avatar, title }) }
      );
      playSfx("equip");
      onSaved({
        avatar: response.character.avatar,
        title: response.character.title
      });
    } catch {
      playSfx("denied");
      setError("Your look could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="look-backdrop">
      <div
        className="look-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="look-title"
      >
        <div className="look-head">
          <h2 id="look-title">Choose your look</h2>
          <button
            type="button"
            className="look-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <p className="look-hint">
          You are level {level}. Clear worlds to earn XP and unlock more.
        </p>

        <h3>Avatar</h3>
        <ul className="look-grid">
          {AVATARS.map((item) => {
            const locked = item.level > level;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className="look-option"
                  aria-pressed={avatar === item.id}
                  disabled={locked}
                  onClick={() => setAvatar(item.id)}
                >
                  <Sprite
                    sheet={item.sheet}
                    height={64}
                    playing={avatar === item.id}
                  />
                  <span>{item.name}</span>
                  {locked && (
                    <small>
                      <Lock size={12} aria-hidden="true" /> Level {item.level}
                    </small>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <h3>Leaderboard title</h3>
        <ul className="look-titles">
          {TITLES.map((item) => {
            const locked = item.level > level;
            return (
              <li key={item.id}>
                <label data-locked={locked}>
                  <input
                    type="radio"
                    name="look-title"
                    value={item.id}
                    checked={title === item.id}
                    disabled={locked}
                    onChange={() => setTitle(item.id)}
                  />
                  {item.name}
                  {locked && <small>Level {item.level}</small>}
                </label>
              </li>
            );
          })}
        </ul>

        {error && (
          <p className="look-error" role="alert">
            {error}
          </p>
        )}
        <div className="look-actions">
          <button type="button" className="look-cancel" onClick={onClose}>
            Cancel
          </button>
          <button type="button" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save my look"}
          </button>
        </div>
      </div>
    </div>
  );
}
