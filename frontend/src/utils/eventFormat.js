import { Drama, Mic2, Music4, Sparkles, Trophy } from "lucide-react";

/**
 * Presentation helpers for events. The backend Event model has no image
 * field, so cards use category-based icon/gradient fallbacks instead of
 * invented image URLs.
 */

export const formatPrice = (value) => {
  const price = Number(value);

  if (!Number.isFinite(price)) {
    return "—";
  }

  return `Rs. ${price.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const formatEventDateTime = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date to be announced";
  }

  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

export const isEventPast = (value) => {
  const time = new Date(value).getTime();
  return !Number.isNaN(time) && time <= Date.now();
};

const CATEGORY_PRESENTATION = [
  {
    match: (category) => category.includes("concert") || category.includes("music"),
    icon: Music4,
    gradient: "from-violet-600 via-purple-600 to-fuchsia-500",
    badge: "bg-violet-100 text-violet-700",
  },
  {
    match: (category) =>
      category.includes("conference") ||
      category.includes("summit") ||
      category.includes("workshop") ||
      category.includes("meetup"),
    icon: Mic2,
    gradient: "from-sky-600 via-blue-600 to-indigo-500",
    badge: "bg-sky-100 text-sky-700",
  },
  {
    match: (category) =>
      category.includes("sport") || category.includes("football") || category.includes("cricket"),
    icon: Trophy,
    gradient: "from-emerald-600 via-green-600 to-teal-500",
    badge: "bg-emerald-100 text-emerald-700",
  },
  {
    match: (category) =>
      category.includes("theatre") ||
      category.includes("theater") ||
      category.includes("drama") ||
      category.includes("play"),
    icon: Drama,
    gradient: "from-amber-500 via-orange-500 to-rose-500",
    badge: "bg-amber-100 text-amber-700",
  },
];

const DEFAULT_PRESENTATION = {
  icon: Sparkles,
  gradient: "from-brand-600 via-brand-500 to-fuchsia-500",
  badge: "bg-brand-50 text-brand-700",
};

export const getCategoryPresentation = (category = "") => {
  const normalized = String(category).toLowerCase();
  return (
    CATEGORY_PRESENTATION.find((entry) => entry.match(normalized)) ||
    DEFAULT_PRESENTATION
  );
};
