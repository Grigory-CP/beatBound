import { useEffect, useRef, useState } from "react";
import { Music, Volume2, VolumeX, X } from "lucide-react";
import {
  chooseSong,
  MUSIC_LIBRARY,
  SCENE_LABEL,
  setMusicMuted,
  setMusicVolume,
  useMusicState
} from "../audio/music";
import "./MusicToggle.css";

/**
 * Music controls on every screen: a round button in the bottom-left corner
 * opens a small panel with mute, a volume slider and a song picker for the
 * current screen.
 */
export default function MusicToggle() {
  const { muted, volume, choices, scene } = useMusicState();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const silent = muted || volume === 0;

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onClick(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div className="music-control" ref={panelRef}>
      {open && (
        <div className="music-panel" role="dialog" aria-label="Music settings">
          <div className="music-panel-head">
            <strong>Music</strong>
            <button
              type="button"
              className="music-close"
              aria-label="Close music settings"
              onClick={() => setOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="music-row">
            <button
              type="button"
              className="music-mute"
              aria-pressed={muted}
              aria-label={muted ? "Turn music on" : "Turn music off"}
              onClick={() => setMusicMuted(!muted)}
            >
              {muted ? (
                <VolumeX size={20} aria-hidden="true" />
              ) : (
                <Volume2 size={20} aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(volume * 100)}
              aria-label="Music volume"
              disabled={muted}
              onChange={(event) =>
                setMusicVolume(Number(event.target.value) / 100)
              }
            />
            <span className="music-value">
              {muted ? "Off" : `${Math.round(volume * 100)}%`}
            </span>
          </div>

          {scene && (
            <label className="music-song">
              {SCENE_LABEL[scene]}
              <select
                value={choices[scene]}
                onChange={(event) => chooseSong(scene, event.target.value)}
              >
                {MUSIC_LIBRARY[scene].map((song) => (
                  <option key={song.id} value={song.id}>
                    {song.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      <button
        type="button"
        className="music-toggle"
        aria-expanded={open}
        aria-label="Music settings"
        data-silent={silent}
        onClick={() => setOpen((value) => !value)}
      >
        {silent ? (
          <VolumeX size={20} aria-hidden="true" />
        ) : (
          <Music size={20} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
