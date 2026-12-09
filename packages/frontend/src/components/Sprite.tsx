import type { CSSProperties } from "react";
import "./Sprite.css";

export interface SpriteSheet {
  /** Path under public/, e.g. "sprites/monster-toad.png". */
  src: string;
  /** Frames laid out left to right. */
  frames: number;
  /** Size of one frame in sprite pixels. */
  width: number;
  height: number;
  /** Animation speed in frames per second. */
  fps?: number;
}

interface SpriteProps {
  sheet: SpriteSheet;
  /** Rendered height in CSS pixels; width keeps the frame's shape. */
  height: number;
  /** false shows the first frame only. */
  playing?: boolean;
  /** Play once and stop on the last frame (effects). */
  once?: boolean;
  className?: string;
  /** Accessible name; decorative when left out. */
  label?: string;
}

/** A pixel-art sprite strip animated with CSS steps(). */
export default function Sprite({
  sheet,
  height,
  playing = true,
  once = false,
  className,
  label
}: SpriteProps) {
  const scale = height / sheet.height;
  const width = Math.round(sheet.width * scale);
  const sheetWidth = width * sheet.frames;
  const duration = sheet.frames / (sheet.fps ?? 8);
  const style = {
    width,
    height,
    backgroundImage: `url(${import.meta.env.BASE_URL}${sheet.src})`,
    backgroundSize: `${sheetWidth}px ${height}px`,
    "--sheet-w": `${sheetWidth}px`,
    animation:
      playing && sheet.frames > 1
        ? `sprite-play ${duration}s steps(${sheet.frames}) ${once ? "1 forwards" : "infinite"}`
        : "none"
  } as CSSProperties;
  return (
    <span
      className={className ? `sprite ${className}` : "sprite"}
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
