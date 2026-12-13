import { Link } from "react-router-dom";
import { EVENT_CATEGORIES } from "../../utils/categoryImages";
import { IconCalendar, IconMapPin, IconTicket } from "../common/Icons";

function CategoryBadgeIcon({ id }) {
  if (id === "conference") return <IconCalendar className="h-5 w-5" />;
  if (id === "sports") return <IconMapPin className="h-5 w-5" />;
  return <IconTicket className="h-5 w-5" />;
}

export function CategoryTiles() {
  return (
    <section
      aria-labelledby="categories-heading"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="categories-heading"
            className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl"
          >
            Explore Categories
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pick a category to explore shows and book tickets.
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {EVENT_CATEGORIES.map((item) => (
          <Link
            key={item.id}
            to={`/events/category/${item.id}`}
            className="group relative h-52 overflow-hidden rounded-2xl text-left shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-violet-600"
          >
            <img
              src={item.image}
              alt={item.label}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-violet-950/45 to-slate-950/20"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-500 text-white shadow-lg">
                <CategoryBadgeIcon id={item.id} />
              </span>
              <p className="font-display text-2xl font-bold text-white">
                {item.label}
              </p>
              <p className="mt-1 text-xs text-slate-200">{item.subtitle}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
