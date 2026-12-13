import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchUpcomingEvents, searchEvents } from "../api/events";
import {
  IconArrowRight,
  IconCalendar,
  IconMapPin,
  IconSearch,
} from "../components/common/Icons";
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
} from "../components/common/StateFeedback";
import { CategoryTiles } from "../components/events/CategoryTiles";
import { EventPosterCard } from "../components/events/EventPosterCard";
import { EventPosterImage } from "../components/events/EventPosterImage";
import { useAuth } from "../context/AuthContext";
import { formatINR, getEventDateParts, hasEventStarted } from "../utils/formatters";

const INITIAL_FILTERS = {
  name: "",
  venue: "",
  category: "",
  start_date: "",
  end_date: "",
  min_price: "",
  max_price: "",
};

const QUICK_CATEGORIES = [
  { id: "", label: "All Shows" },
  { id: "concert", label: "Concerts" },
  { id: "conference", label: "Conferences" },
  { id: "sports", label: "Sports" },
  { id: "theatre", label: "Theatre" },
];

const POPULAR_CITIES = [
  { city: "Mumbai", hubs: "BKC · Mahalaxmi · Prithvi Theatre" },
  { city: "Bengaluru", hubs: "Whitefield · Palace Grounds · Indiranagar" },
  { city: "New Delhi", hubs: "Mandi House · Siri Fort · Pragati Maidan" },
  { city: "Pune", hubs: "Nagar Road · Koregaon Park · Balewadi" },
  { city: "Chennai", hubs: "Nehru Stadium · Mylapore · Guindy" },
  { city: "Hyderabad", hubs: "HITEC City · Jubilee Hills · Gachibowli" },
];

const GUARANTEES = [
  {
    title: "Atomic Seat Locking",
    body: "Concurrent ticket requests update inventory atomically so seats are never oversold.",
  },
  {
    title: "Price Saved at Checkout",
    body: "Every booking records the exact ticket price and INR total at the moment of purchase.",
  },
  {
    title: "UTC-Accurate Schedules",
    body: "Start times are stored in UTC; past or already-started events automatically lock.",
  },
  {
    title: "Pre-Show Cancellation",
    body: "Cancel confirmed bookings once before showtime and seats return to the pool immediately.",
  },
];

const FAQS = [
  {
    q: "Why do I need an account to browse live events?",
    a: "All live box office listings and search endpoints are protected by JWT authentication so seat inventory and personal bookings remain secure.",
  },
  {
    q: "What happens if an organizer changes the ticket price after I book?",
    a: "Your booking stores the unit price and total in INR at the time of booking, so existing confirmed bookings never change.",
  },
  {
    q: "When can I cancel a booking?",
    a: "You can cancel any confirmed booking from My Bookings before the event starts. Seats are restored automatically, and a booking can only be cancelled once.",
  },
  {
    q: "Are ticket counts restricted?",
    a: "Ticket quantities must be whole numbers of at least 1 and cannot exceed the available seats remaining for that event.",
  },
];

function hasAnyFilter(filters) {
  return Object.values(filters).some((value) => String(value).trim() !== "");
}

export function HomePage() {
  const { isAuthenticated, token, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [allUpcoming, setAllUpcoming] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [hasSubmittedSearch, setHasSubmittedSearch] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadEvents = useCallback(
    async (activeFilters) => {
      if (!token) return;
      setLoading(true);
      setError("");
      try {
        const useSearch = hasAnyFilter(activeFilters);
        const list = useSearch
          ? await searchEvents(token, activeFilters)
          : await fetchUpcomingEvents(token);
        setEvents(list);
        if (!useSearch) setAllUpcoming(list);
      } catch (err) {
        setError(err.message || "Could not load upcoming events.");
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    if (isAuthenticated && token) {
      loadEvents(INITIAL_FILTERS);
    } else {
      setEvents([]);
      setAllUpcoming([]);
    }
  }, [isAuthenticated, token, loadEvents]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setHasSubmittedSearch(hasAnyFilter(filters));
    loadEvents(filters);
    document
      .getElementById("events-grid-heading")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCategorySelect = (category) => {
    if (category) {
      navigate(`/events/category/${category}`);
      return;
    }

    handleResetFilters();
  };

  const handleCityClick = (city) => {
    if (!isAuthenticated) return;
    const next = { ...filters, venue: city };
    setFilters(next);
    setHasSubmittedSearch(true);
    loadEvents(next);
    document
      .getElementById("events-grid-heading")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setHasSubmittedSearch(false);
    loadEvents(INITIAL_FILTERS);
  };

  const spotlightEvent =
    allUpcoming.find(
      (evt) => evt.available_seats > 0 && !hasEventStarted(evt.start_time)
    ) ||
    allUpcoming[0] ||
    null;

  return (
    <div>
      {!isAuthenticated ? (
        <section className="relative isolate min-h-[500px] overflow-hidden bg-[#35105f] sm:min-h-[560px]">
          <img
            src="/images/hero.jpg"
            alt=""
            className="hero-image-drift absolute inset-0 h-full w-full object-cover opacity-65"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-indigo-950/45 via-purple-900/35 to-fuchsia-950/45"
          />
          <div
            aria-hidden="true"
            className="hero-light-orb pointer-events-none absolute -left-20 top-0 h-80 w-80 rounded-full bg-violet-500/45 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="hero-light-orb hero-light-orb--pink pointer-events-none absolute -right-20 top-12 h-96 w-96 rounded-full bg-fuchsia-400/35 blur-3xl"
          />

          <div className="relative mx-auto flex min-h-[500px] max-w-5xl flex-col items-center justify-center px-4 py-20 text-center sm:min-h-[560px] sm:px-6 lg:px-8">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-white shadow-sm backdrop-blur-sm">
              Live Entertainment · India Box Office
            </p>
            <h1 className="mt-6 max-w-4xl font-sans text-4xl font-extrabold leading-[1.08] tracking-tight text-white drop-shadow-lg sm:text-6xl lg:text-7xl">
              Book your favourite{" "}
              <span className="text-fuchsia-200">concerts &amp; live events</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/90 drop-shadow sm:text-lg">
              Safe, reliable ticketing across India. Concerts, conferences, stadium
              matches, and stage theatre—your pass to unforgettable nights.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-600 px-8 py-3.5 text-sm font-semibold uppercase tracking-wider text-white shadow-xl shadow-purple-950/25 transition-transform hover:-translate-y-0.5"
              >
                <span>Find your next show</span>
                <IconArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="rounded-full border border-white/40 bg-white/15 px-8 py-3.5 text-sm font-semibold uppercase tracking-wider text-white backdrop-blur-sm transition-colors hover:bg-white/25"
              >
                Join SABHA
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* Floating Overlapping Gradient Search Card */}
      <section
        aria-label="Event search"
        className={`relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 ${
          isAuthenticated ? "pt-8" : "-mt-24"
        }`}
      >
        <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#252275] via-[#4338CA] to-[#7C3AED] p-6 text-white shadow-2xl ring-1 ring-white/20 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-white/15 pb-5 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-mint">
                Welcome to SABHA
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-white">
                What are you looking for?
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {QUICK_CATEGORIES.map((cat) => {
                const active = filters.category === cat.id;
                return (
                  <button
                    key={cat.id || "all"}
                    type="button"
                    disabled={!isAuthenticated}
                    onClick={() => handleCategorySelect(cat.id)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all ${
                      !isAuthenticated
                        ? "cursor-default bg-white/10 text-white/75"
                        : active
                          ? "bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md"
                          : "bg-white/10 text-white/90 hover:bg-white/20"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!authLoading && !isAuthenticated ? (
            <div className="mt-5 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <p className="text-sm text-white/90">
                Sign in to search live upcoming events by name, city, venue, UTC
                date window, and INR price range.
              </p>
              <Link
                to="/login"
                className="shrink-0 rounded-full bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-indigo-950 transition-colors hover:bg-mint"
              >
                Sign in to Search
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSearchSubmit} className="mt-5">
              <div className="grid gap-3 md:grid-cols-12">
                <div className="md:col-span-5">
                  <label htmlFor="search-name" className="block text-xs font-medium text-white/85">
                    Search for events
                  </label>
                  <div className="relative mt-1">
                    <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/65" />
                    <input
                      id="search-name"
                      type="text"
                      value={filters.name}
                      onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                      placeholder="Concerts, theatre, summits..."
                      className="w-full rounded-xl border border-white/20 bg-white/10 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/60"
                    />
                  </div>
                </div>
                <div className="md:col-span-4">
                  <label htmlFor="search-venue" className="block text-xs font-medium text-white/85">
                    City or venue
                  </label>
                  <div className="relative mt-1">
                    <IconMapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/65" />
                    <input
                      id="search-venue"
                      type="text"
                      value={filters.venue}
                      onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
                      placeholder="Mumbai, Bengaluru, Pune..."
                      className="w-full rounded-xl border border-white/20 bg-white/10 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/60"
                    />
                  </div>
                </div>
                <div className="flex items-end md:col-span-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition-opacity hover:opacity-95 disabled:cursor-wait disabled:opacity-70"
                  >
                    {loading ? "Searching..." : "Search Events"}
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  aria-expanded={showAdvanced}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85 underline hover:text-mint"
                >
                  <IconCalendar className="h-3.5 w-3.5" />
                  <span>
                    {showAdvanced
                      ? "Hide date & INR price filters"
                      : "Filter by UTC date range & INR price"}
                  </span>
                </button>
                {hasAnyFilter(filters) ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-xs font-semibold text-mint hover:underline"
                  >
                    Reset all filters
                  </button>
                ) : null}
              </div>

              {showAdvanced ? (
                <div className="mt-4 grid gap-3 border-t border-white/15 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label htmlFor="search-start-date" className="block text-xs font-medium text-white/85">
                      From date (UTC)
                    </label>
                    <input
                      id="search-start-date"
                      type="date"
                      value={filters.start_date}
                      onChange={(e) =>
                        setFilters({ ...filters, start_date: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="search-end-date" className="block text-xs font-medium text-white/85">
                      To date (UTC)
                    </label>
                    <input
                      id="search-end-date"
                      type="date"
                      value={filters.end_date}
                      onChange={(e) =>
                        setFilters({ ...filters, end_date: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="search-min-price" className="block text-xs font-medium text-white/85">
                      Min price (INR)
                    </label>
                    <input
                      id="search-min-price"
                      type="number"
                      min="0"
                      value={filters.min_price}
                      onChange={(e) =>
                        setFilters({ ...filters, min_price: e.target.value })
                      }
                      placeholder="0"
                      className="mt-1 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/55"
                    />
                  </div>
                  <div>
                    <label htmlFor="search-max-price" className="block text-xs font-medium text-white/85">
                      Max price (INR)
                    </label>
                    <input
                      id="search-max-price"
                      type="number"
                      min="0"
                      value={filters.max_price}
                      onChange={(e) =>
                        setFilters({ ...filters, max_price: e.target.value })
                      }
                      placeholder="5000"
                      className="mt-1 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/55"
                    />
                  </div>
                </div>
              ) : null}
            </form>
          )}
        </div>
      </section>

      {/* Category Cards with Photos */}
      <CategoryTiles />

      {/* Spotlight Next Event Banner (Authenticated Only) */}
      {isAuthenticated && !hasSubmittedSearch && spotlightEvent ? (
        <section aria-labelledby="spotlight-heading" className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-violet-100 bg-white text-slate-900 shadow-xl shadow-violet-950/5">
            <EventPosterImage
              event={spotlightEvent}
              decorative
              className="absolute inset-0 h-full w-full object-cover opacity-20"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/85 to-white/65"
            />
            <div className="relative flex flex-col justify-between gap-6 p-7 sm:p-10 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <span className="inline-flex rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-violet-800 ring-1 ring-violet-200">
                  Next Show · {spotlightEvent.category}
                </span>
                <h2
                  id="spotlight-heading"
                  className="mt-3 font-display text-3xl font-bold text-slate-950 sm:text-4xl"
                >
                  {spotlightEvent.name}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {spotlightEvent.venue} ·{" "}
                  {getEventDateParts(spotlightEvent.start_time).fullDate}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Price
                  </p>
                  <p className="text-2xl font-bold tabular-nums text-slate-950">
                    {formatINR(spotlightEvent.ticket_price)}
                  </p>
                  <p className="text-xs font-medium text-violet-700">
                    {spotlightEvent.available_seats} seats left
                  </p>
                </div>
                <Link
                  to={`/events/${spotlightEvent.id}`}
                  className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-7 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-violet-900/15 transition-opacity hover:opacity-90"
                >
                  Reserve Seats
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Upcoming Events Grid (Authenticated Only) */}
      {isAuthenticated ? (
        <section
          aria-labelledby="events-grid-heading"
          className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-rose-500 dark:text-mint">
                Live Box Office
              </p>
              <h2
                id="events-grid-heading"
                className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl"
              >
                {hasAnyFilter(filters) ? "Search results" : "Upcoming events"}
              </h2>
            </div>
            <p aria-live="polite" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {loading
                ? "Searching events..."
                : `${events.length} matching event${events.length === 1 ? "" : "s"}`}
            </p>
          </div>

          <div className="mb-6">
            <ErrorBanner message={error} onRetry={() => loadEvents(filters)} />
          </div>

          {loading ? (
            <LoadingState label="Fetching live events..." />
          ) : events.length === 0 ? (
            <EmptyState
              title="No matching upcoming events"
              description={
                hasAnyFilter(filters)
                  ? "Try clearing one of your search filters or widening the INR price range."
                  : "No upcoming events are scheduled yet."
              }
              action={
                hasAnyFilter(filters) ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="rounded-full bg-gradient-to-r from-rose-500 to-indigo-600 px-6 py-2.5 text-xs font-semibold text-white"
                  >
                    Show all upcoming events
                  </button>
                ) : null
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
      ) : null}

      {!isAuthenticated ? (
        <>
      {/* Useful Content: Indian Venue Cities */}
      <section aria-labelledby="cities-heading" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-500 dark:text-mint">
            Across India
          </p>
          <h2
            id="cities-heading"
            className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl"
          >
            Active cities &amp; venue districts
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isAuthenticated
              ? "Click any city to filter upcoming shows near that venue district."
              : "Sign in to filter live shows across major Indian auditoriums and arenas."}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR_CITIES.map((item) => (
            <button
              key={item.city}
              type="button"
              disabled={!isAuthenticated}
              onClick={() => handleCityClick(item.city)}
              className={`group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all dark:border-white/10 dark:bg-card ${
                isAuthenticated
                  ? "hover:-translate-y-0.5 hover:border-rose-400 dark:hover:border-mint/50"
                  : "cursor-default"
              }`}
            >
              <div>
                <p className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  {item.city}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {item.hubs}
                </p>
              </div>
              <IconMapPin className="h-5 w-5 shrink-0 text-slate-400 transition-colors group-hover:text-rose-500 dark:group-hover:text-mint" />
            </button>
          ))}
        </div>
      </section>

      {/* Useful Content: Platform Ticketing Guarantees */}
      <section aria-labelledby="guarantees-heading" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-500 dark:text-mint">
          How Ticketing Works
        </p>
        <h2
          id="guarantees-heading"
          className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl"
        >
          Built for fair, transparent reservations
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {GUARANTEES.map((item, index) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-card"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-rose-500 to-indigo-600 text-xs font-bold text-white">
                0{index + 1}
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-950 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Useful Content: Ticketing FAQ */}
      <section aria-labelledby="faq-heading" className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-500 dark:text-mint">
            Good to Know
          </p>
          <h2
            id="faq-heading"
            className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl"
          >
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-card"
            >
              <summary className="cursor-pointer list-none font-display text-base font-bold text-slate-950 dark:text-white">
                <span className="flex items-center justify-between gap-4">
                  <span>{item.q}</span>
                  <span className="text-rose-500 transition-transform group-open:rotate-45 dark:text-mint">
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>
        </>
      ) : null}
    </div>
  );
}
