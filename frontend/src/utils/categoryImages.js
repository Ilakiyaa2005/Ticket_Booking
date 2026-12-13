export const EVENT_CATEGORIES = [
  {
    id: "concert",
    label: "Concerts",
    subtitle: "Live music experiences & acoustic tours",
    image: "/images/concert.jpg",
  },
  {
    id: "conference",
    label: "Conferences",
    subtitle: "Tech summits, workshops & creator talks",
    image: "/images/conference.jpg",
  },
  {
    id: "sports",
    label: "Sports",
    subtitle: "Epic stadium matches & tournaments",
    image: "/images/sports.jpg",
  },
  {
    id: "theatre",
    label: "Theatre",
    subtitle: "Auditorium drama & storytelling nights",
    image: "/images/theatre.jpg",
  },
];

const CATEGORY_ALIASES = {
  concerts: "concert",
  "live music": "concert",
  conferences: "conference",
  sport: "sports",
  theater: "theatre",
  theaters: "theatre",
  theatres: "theatre",
};

export function getCategoryImage(category) {
  const key = String(category || "").trim().toLowerCase();
  const categoryId = CATEGORY_ALIASES[key] || key;
  return (
    EVENT_CATEGORIES.find((item) => item.id === categoryId)?.image ||
    "/images/hero.jpg"
  );
}
