import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { searchEvents } from "../api/events";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
} from "../components/common/StateFeedback";
import { EventPosterCard } from "../components/events/EventPosterCard";
import { useAuth } from "../context/AuthContext";
import { EVENT_CATEGORIES } from "../utils/categoryImages";

export function CategoryEventsPage() {
  const { category } = useParams();
  const { token } = useAuth();
  const categoryInfo = EVENT_CATEGORIES.find((item) => item.id === category);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEvents = useCallback(async () => {
    if (!token || !categoryInfo) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const results = await searchEvents(token, { category: categoryInfo.id });
      setEvents(results);
    } catch (err) {
      setError(err.message || "Could not load events for this category.");
    } finally {
      setLoading(false);
    }
  }, [categoryInfo, token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  if (!categoryInfo) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <ErrorBanner message="This event category could not be found." />
        <Link
          to="/events"
          className="mt-4 inline-block text-sm font-semibold text-violet-700 hover:underline"
        >
          Browse all events
        </Link>
      </div>
    );
  }

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-violet-950">
        <img
          src={categoryInfo.image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-violet-950/85 via-violet-950/60 to-fuchsia-950/45"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <Link
            to="/events"
            className="inline-flex rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
          >
            &larr; All events
          </Link>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-200">
            Explore SABHA
          </p>
          <h1 className="mt-2 font-sans text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            {categoryInfo.label}
          </h1>
          <p className="mt-3 max-w-xl text-base text-white/85 sm:text-lg">
            {categoryInfo.subtitle}. Find your next experience and reserve your
            seats in just a few steps.
          </p>
        </div>
      </section>

      <section
        aria-labelledby="category-events-heading"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-700">
              {categoryInfo.label}
            </p>
            <h2
              id="category-events-heading"
              className="mt-1 font-display text-2xl font-bold text-slate-950 sm:text-3xl"
            >
              Upcoming {categoryInfo.label}
            </h2>
          </div>
          {!loading && !error ? (
            <p className="text-xs font-medium text-slate-500">
              {events.length} event{events.length === 1 ? "" : "s"} available
            </p>
          ) : null}
        </div>

        <div className="mb-5">
          <ErrorBanner message={error} onRetry={loadEvents} />
        </div>

        {loading ? (
          <LoadingState label={`Finding ${categoryInfo.label.toLowerCase()}...`} />
        ) : events.length === 0 ? (
          <EmptyState
            title={`No upcoming ${categoryInfo.label.toLowerCase()} yet`}
            description="Check back soon or browse another category to find your next event."
            action={
              <Link
                to="/events"
                className="inline-block rounded-full bg-violet-600 px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-700"
              >
                Browse all events
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event) => (
              <EventPosterCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
