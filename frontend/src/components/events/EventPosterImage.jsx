import { getEventImage } from "../../utils/eventImages";

export function EventPosterImage({
  event,
  className = "",
  decorative = false,
}) {
  return (
    <img
      src={getEventImage(event)}
      alt={decorative ? "" : `${event.name} event poster`}
      aria-hidden={decorative ? "true" : undefined}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}
