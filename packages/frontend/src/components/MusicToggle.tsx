import { Music, VolumeX } from "lucide-react";
import { setMusicMuted, useMusicMuted } from "../audio/music";
import "./MusicToggle.css";

/** Mute/unmute the background music; shown on every screen. */
export default function MusicToggle() {
  const muted = useMusicMuted();
  return (
    <button
      type="button"
      className="music-toggle"
      aria-pressed={muted}
      aria-label={muted ? "Turn music on" : "Turn music off"}
      title={muted ? "Turn music on" : "Turn music off"}
      onClick={() => setMusicMuted(!muted)}
    >
      {muted ? (
        <VolumeX size={20} aria-hidden="true" />
      ) : (
        <Music size={20} aria-hidden="true" />
      )}
    </button>
  );
}
