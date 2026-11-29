// Shared by the booking form (browser) and the booking API (server).

export const SHOOT_TYPES = [
  "Wedding film & photography",
  "Pre-wedding shoot",
  "Property / hotel shoot",
  "Brand film or reels",
  "Corporate event",
  "Music video",
  "Something else",
] as const;

export type ShootType = (typeof SHOOT_TYPES)[number];

/** The shoot type to preselect when the form is opened from a given page. */
export const SHOOT_TYPE_FOR_PATH: Record<string, ShootType> = {
  "/weddings": "Wedding film & photography",
  "/property": "Property / hotel shoot",
  "/films": "Brand film or reels",
  "/corporate": "Corporate event",
};

export const LIMITS = { name: 80, phone: 20, message: 1000 };

export type BookingInput = {
  name: string;
  phone: string;
  shootType: string;
  dateFrom: string; // YYYY-MM-DD
  dateTo: string; // YYYY-MM-DD
  message: string;
};

export type Booking = BookingInput & { id: string; createdAt: string };

/** "2026-12-04" -> "4 Dec 2026" */
export function prettyDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}`;
}

export function prettyRange(from: string, to: string) {
  return from === to ? prettyDate(from) : `${prettyDate(from)} to ${prettyDate(to)}`;
}
