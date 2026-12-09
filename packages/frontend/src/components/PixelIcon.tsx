export type PixelIconName = "check" | "cross" | "play" | "arrow";

/** Icons drawn from the Fantasy UI pack (public/fantasy); the rest from public/ui. */
const FANTASY = new Set<PixelIconName>(["check", "cross", "play"]);

/** A sprite icon from the pixel UI packs, drawn crisp. */
export default function PixelIcon({
  name,
  className
}: {
  name: PixelIconName;
  className?: string;
}) {
  return (
    <img
      className={className ? `pixel-icon ${className}` : "pixel-icon"}
      src={`${import.meta.env.BASE_URL}${FANTASY.has(name) ? "fantasy" : "ui"}/icon-${name}.png`}
      alt=""
      aria-hidden="true"
    />
  );
}
