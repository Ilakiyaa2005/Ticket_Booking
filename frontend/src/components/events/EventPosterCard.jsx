import { Link, useLocation } from "react-router-dom";
import {
  formatINR,
  getEventDateParts,
  hasEventStarted,
} from "../../utils/formatters";
import { IconCalendar, IconMapPin, IconTicket } from "../common/Icons";
import { EventPosterImage } from "./EventPosterImage";

export function EventPosterCard({ event }) {
  const location = useLocation();
  const dateParts = getEventDateParts(event.start_time);
  const soldOut = event.available_seats <= 0;
  const started = hasEventStarted(event.start_time);
  const disabled = soldOut || started;

  let buttonText = "Get Tickets";
  if (started) buttonText = "Started";
  else if (soldOut) buttonText = "Sold Out";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-card">
      <Link
        to={`/events/${event.id}`}
        state={{ from: location.pathname }}
        className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900"
        aria-label={`${event.name} event poster`}
      >
        <EventPosterImage
          event={event}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent"
        />
        <span className="absolute right-3 top-3 rounded-full bg-violet-600/90 px-3 py-1 text-[11px] font-semibold capitalize text-white shadow-sm backdrop-blur-sm">
          {event.category}
        </span>
        <span
          className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-sm ${
            soldOut
              ? "bg-rose-600 text-white"
              : "bg-white/90 text-slate-900"
          }`}
        >
          {soldOut ? "Sold out" : `${event.available_seats} left`}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="font-display text-lg font-bold leading-snug text-slate-900 dark:text-white">
            <Link
              to={`/events/${event.id}`}
              state={{ from: location.pathname }}
              className="transition-colors hover:text-violet-700 dark:hover:text-violet-300"
            >
              {event.name}
            </Link>
          </h3>
          <p className="mt-1 text-xs font-medium text-violet-700 dark:text-violet-300">
            #{event.event_code}
          </p>

          <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <p className="flex items-center gap-1.5">
              <IconCalendar className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
              <span>
                {dateParts.weekday}, {dateParts.day} {dateParts.month} · {dateParts.time}
              </span>
            </p>
            <p className="flex items-start gap-1.5">
              <IconMapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
              <span>{event.venue}</span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-white/10">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Starting at
            </p>
            <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {formatINR(event.ticket_price)}
            </p>
          </div>

          {disabled ? (
            <button
              type="button"
              disabled
              className="cursor-not-allowed rounded-xl bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-400"
            >
              {buttonText}
            </button>
          ) : (
            <Link
              to={`/events/${event.id}`}
              state={{ from: location.pathname }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-violet-700"
            >
              <IconTicket className="h-3.5 w-3.5" />
              <span>{buttonText}</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
