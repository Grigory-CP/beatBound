export type PixelIconName = "check" | "cross" | "play" | "arrow";

/** A sprite icon from the pixel UI pack (public/ui), drawn crisp. */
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
      src={`${import.meta.env.BASE_URL}ui/icon-${name}.png`}
      alt=""
      aria-hidden="true"
    />
  );
}
