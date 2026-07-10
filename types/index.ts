// ─── TypeScript Types for Quantum Real Estate Lean v1 ─────────────────────

// ── Enums ──────────────────────────────────────────────────
export type UserRole = "admin" | "agent" | "user";
export type PropertyType = "apartment" | "villa" | "plot" | "commercial";
export type ListingType = "sale" | "rent";
export type PropertyStatus = "available" | "pending" | "sold" | "rented";
export type FurnishingStatus = "furnished" | "semi_furnished" | "unfurnished";
export type InquiryStatus = "new" | "read" | "replied";
export type SubscriptionPlan = "free" | "pro";

// ── Database Models ────────────────────────────────────────
export interface Organization {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  subscription_plan: SubscriptionPlan;
  created_at: string;
}

export interface User {
  id: string;
  organization_id?: string;
  full_name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatar_url?: string;
  is_verified: boolean;
  created_at: string;
}

export interface AgentProfile {
  id: string;
  user_id: string;
  license_no?: string;
  experience_years: number;
  bio?: string;
  rating: number;
  created_at: string;
  // Joined
  user?: User;
}

export interface Location {
  id: string;
  city: string;
  state: string;
  country: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
}

export interface PropertyImage {
  id: string;
  property_id: string;
  image_url: string;
  cloudinary_id?: string;
  is_primary: boolean;
  display_order: number;
}

export interface Property {
  id: string;
  organization_id?: string;
  agent_id?: string;
  title: string;
  description?: string;
  property_type: PropertyType;
  listing_type: ListingType;
  status: PropertyStatus;
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  area_sqft?: number;
  furnishing?: FurnishingStatus;
  location_id?: string;
  amenities: string[];
  year_built?: number;
  floor_number?: number;
  total_floors?: number;
  parking_spaces: number;
  is_featured: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
  // Joined relations
  location?: Location;
  images?: PropertyImage[];
  agent?: AgentProfile & { user: User };
  is_favorited?: boolean;
  favorites_count?: number;
  inquiries_count?: number;
}

export interface Favorite {
  user_id: string;
  property_id: string;
  created_at: string;
  property?: Property;
}

export interface Inquiry {
  id: string;
  user_id: string;
  property_id: string;
  agent_id?: string;
  message: string;
  status: InquiryStatus;
  reply?: string;
  replied_at?: string;
  created_at: string;
  // Joined
  property?: Property;
  user?: User;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "inquiry" | "approval";
  link?: string;
  is_read: boolean;
  created_at: string;
}

// ── API Request / Response Types ───────────────────────────
export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApiError {
  error: string;
  message: string;
  status: number;
}

// ── Search & Filter Types ───────────────────────────────────
export interface PropertyFilters {
  query?: string;
  city?: string;
  state?: string;
  property_type?: PropertyType;
  listing_type?: ListingType;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  bathrooms?: number;
  furnishing?: FurnishingStatus;
  amenities?: string[];
  status?: PropertyStatus;
  is_featured?: boolean;
  sort_by?: "price_asc" | "price_desc" | "newest" | "oldest" | "area";
  page?: number;
  page_size?: number;
}

// ── Form Types ──────────────────────────────────────────────
export interface RegisterFormData {
  full_name: string;
  email: string;
  password: string;
  role: "user" | "agent";
  phone?: string;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface PropertyFormData {
  title: string;
  description: string;
  property_type: PropertyType;
  listing_type: ListingType;
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  area_sqft?: number;
  furnishing?: FurnishingStatus;
  amenities: string[];
  year_built?: number;
  floor_number?: number;
  total_floors?: number;
  parking_spaces: number;
  city: string;
  state: string;
  country: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
}

export interface InquiryFormData {
  message: string;
  property_id: string;
}

// ── Analytics ───────────────────────────────────────────────
export interface AdminAnalytics {
  total_users: number;
  total_agents: number;
  total_properties: number;
  available_properties: number;
  pending_approvals: number;
  total_inquiries: number;
  total_favorites: number;
  new_users_this_month: number;
  new_properties_this_month: number;
  property_views_this_month: number;
}
