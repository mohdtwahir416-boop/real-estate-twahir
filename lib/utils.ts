import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind classes safely */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format currency */
export function formatPrice(
  price: number,
  currency: string = "INR",
  compact: boolean = false
): string {
  if (compact) {
    if (price >= 10_000_000) return `₹${(price / 10_000_000).toFixed(2)} Cr`;
    if (price >= 100_000)    return `₹${(price / 100_000).toFixed(1)} L`;
    return `₹${price.toLocaleString("en-IN")}`;
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(price);
}

/** Format date */
export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(new Date(date));
}

/** Format relative time (e.g., "2 days ago") */
export function formatRelativeTime(date: string | Date): string {
  const now = Date.now();
  const then = new Date(date).getTime();
  const diff = now - then;

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours   = Math.floor(minutes / 60);
  const days    = Math.floor(hours   / 24);
  const months  = Math.floor(days    / 30);

  if (months  > 0) return `${months}mo ago`;
  if (days    > 0) return `${days}d ago`;
  if (hours   > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "Just now";
}

/** Truncate text */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
}

/** Slugify a string */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Get initials from name */
export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** Property type label */
export function getPropertyTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    apartment:  "Apartment",
    villa:      "Villa",
    plot:       "Plot",
    commercial: "Commercial",
  };
  return labels[type] ?? type;
}

/** Listing type label */
export function getListingTypeLabel(type: string): string {
  return type === "sale" ? "For Sale" : "For Rent";
}

/** Status label and style */
export function getStatusInfo(status: string): { label: string; className: string } {
  const map: Record<string, { label: string; className: string }> = {
    available: { label: "Available",  className: "status-available" },
    pending:   { label: "Pending",    className: "status-pending"   },
    sold:      { label: "Sold",       className: "status-sold"      },
    rented:    { label: "Rented",     className: "status-rented"    },
  };
  return map[status] ?? { label: status, className: "badge-muted" };
}

/** Build query string from filters */
export function buildQueryString(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      sp.set(key, String(value));
    }
  }
  return sp.toString();
}

/** Get primary image URL for a property */
export function getPrimaryImage(
  images: Array<{ image_url: string; is_primary: boolean }> | undefined,
  fallback: string = "/images/property-placeholder.jpg"
): string {
  if (!images || images.length === 0) return fallback;
  const primary = images.find((img) => img.is_primary);
  return primary?.image_url ?? images[0]?.image_url ?? fallback;
}

/** Delay utility */
export const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Generate a random color for avatar fallback */
export function getAvatarColor(name: string): string {
  const colors = [
    "#1A3C8B", "#0070F3", "#10B981", "#F59E0B",
    "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4",
  ];
  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
}
