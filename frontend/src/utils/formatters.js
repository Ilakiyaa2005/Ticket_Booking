export function formatINR(amount) {
  const numeric = Number(amount) || 0;
  const hasFraction = Math.round(numeric * 100) % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function getEventDateParts(isoString) {
  const date = new Date(isoString);
  return {
    day: date.toLocaleDateString("en-IN", { day: "2-digit" }),
    month: date.toLocaleDateString("en-IN", { month: "short" }).toUpperCase(),
    year: date.toLocaleDateString("en-IN", { year: "numeric" }),
    weekday: date.toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase(),
    time: date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }),
    fullDate: date.toLocaleString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }),
  };
}

export function hasEventStarted(isoString) {
  return new Date(isoString).getTime() <= Date.now();
}
