import Link from "next/link";
import { Suspense } from "react";
import {
  Search, MapPin, ArrowRight, Star, Shield, Zap,
  Building2, Home, Warehouse, TreePine, TrendingUp,
  Users, CheckCircle2, ChevronRight, Play,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";

// ── Featured Properties Skeleton ──────────────────────────
function PropertyCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton h-52 w-full" />
      <div className="p-4 space-y-3">
        <div className="skeleton h-5 w-3/4" />
        <div className="skeleton h-4 w-1/2" />
        <div className="flex gap-3">
          <div className="skeleton h-4 w-16" />
          <div className="skeleton h-4 w-16" />
          <div className="skeleton h-4 w-16" />
        </div>
        <div className="skeleton h-6 w-1/3" />
      </div>
    </div>
  );
}

// ── Property Card Component ────────────────────────────────
function FeaturedPropertyCard({ property }: { property: {
  id: string; title: string; price: number; city: string; state: string;
  property_type: string; listing_type: string; bedrooms: number | null;
  bathrooms: number | null; area_sqft: number | null;
  primary_image: string | null; status: string;
}}) {
  const priceFormatted =
    property.price >= 10_000_000
      ? `₹${(property.price / 10_000_000).toFixed(2)} Cr`
      : property.price >= 100_000
      ? `₹${(property.price / 100_000).toFixed(1)} L`
      : `₹${property.price.toLocaleString("en-IN")}`;

  return (
    <Link
      href={`/properties/${property.id}`}
      className="card card-interactive group block"
      aria-label={`View ${property.title} - ${priceFormatted}`}
    >
      <div className="relative h-52 bg-gray-100 overflow-hidden">
        {property.primary_image ? (
          <img
            src={property.primary_image}
            alt={`${property.title} property image`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary-100 to-accent-100 flex items-center justify-center">
            <Building2 className="w-16 h-16 text-primary-300" aria-hidden="true" />
          </div>
        )}
        {/* Badges */}
        <div className="absolute top-3 left-3 flex gap-2">
          <span className={`badge ${property.listing_type === "sale" ? "badge-accent" : "badge-success"}`}>
            {property.listing_type === "sale" ? "For Sale" : "For Rent"}
          </span>
        </div>
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" aria-hidden="true" />
      </div>

      <div className="p-4">
        <h3 className="font-heading font-600 text-gray-900 line-clamp-1 group-hover:text-primary-500 transition-colors">
          {property.title}
        </h3>
        <p className="flex items-center gap-1 text-sm text-gray-500 mt-1">
          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
          {property.city}, {property.state}
        </p>

        {/* Stats */}
        <div className="flex items-center gap-3 mt-3 text-sm text-gray-600">
          {property.bedrooms != null && (
            <span className="flex items-center gap-1">
              <span className="font-medium">{property.bedrooms}</span> BHK
            </span>
          )}
          {property.bathrooms != null && (
            <span className="flex items-center gap-1">
              <span className="font-medium">{property.bathrooms}</span> Bath
            </span>
          )}
          {property.area_sqft != null && (
            <span className="flex items-center gap-1">
              <span className="font-medium">{property.area_sqft.toLocaleString()}</span> sq.ft
            </span>
          )}
        </div>

        {/* Price + Type */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <span className="text-xl font-heading font-700 text-primary-500">{priceFormatted}</span>
          <span className="badge badge-muted capitalize">{property.property_type}</span>
        </div>
      </div>
    </Link>
  );
}

// ── Featured Properties Section (Server Component) ─────────
async function FeaturedProperties() {
  try {
    const supabase = await createClient();
    const { data: properties } = await supabase
      .from("properties")
      .select(`
        id, title, price, property_type, listing_type, status,
        bedrooms, bathrooms, area_sqft,
        location:locations(city, state),
        images:property_images(image_url, is_primary, display_order)
      `)
      .eq("status", "available")
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(6);

    if (!properties || properties.length === 0) {
      return (
        <div className="text-center py-12 text-gray-500">
          <Building2 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>Featured listings coming soon.</p>
        </div>
      );
    }

    const mapped = properties.map((p: any) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      city: p.location?.city ?? "—",
      state: p.location?.state ?? "",
      property_type: p.property_type,
      listing_type: p.listing_type,
      bedrooms: p.bedrooms,
      bathrooms: p.bathrooms,
      area_sqft: p.area_sqft,
      status: p.status,
      primary_image:
        (p.images as any[])?.find((i: any) => i.is_primary)?.image_url ??
        (p.images as any[])?.[0]?.image_url ??
        null,
    }));

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {mapped.map((property) => (
          <FeaturedPropertyCard key={property.id} property={property} />
        ))}
      </div>
    );
  } catch {
    // Fallback if DB not connected yet
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <PropertyCardSkeleton key={i} />
        ))}
      </div>
    );
  }
}

// ── Stats ──────────────────────────────────────────────────
const stats = [
  { value: "10,000+", label: "Properties Listed", icon: Building2 },
  { value: "5,000+",  label: "Happy Clients",     icon: Users      },
  { value: "500+",    label: "Expert Agents",      icon: Star       },
  { value: "98%",     label: "Client Satisfaction", icon: CheckCircle2 },
];

// ── Property Categories ────────────────────────────────────
const categories = [
  { type: "apartment",  label: "Apartments",  icon: Building2,  color: "from-blue-500 to-indigo-600",   count: "3,200+" },
  { type: "villa",      label: "Villas",      icon: Home,        color: "from-emerald-500 to-teal-600",  count: "1,100+" },
  { type: "commercial", label: "Commercial",  icon: Warehouse,   color: "from-orange-500 to-amber-600",  count: "800+"   },
  { type: "plot",       label: "Plots",       icon: TreePine,    color: "from-purple-500 to-violet-600", count: "600+"   },
];

// ── Why Choose Twahir ──────────────────────────────────────
const features = [
  {
    icon: Shield,
    title:       "Verified Listings",
    description: "Every property is verified by our team before going live. No fake listings, ever.",
  },
  {
    icon: Zap,
    title:       "Instant Matching",
    description: "Advanced filters and map search help you find your ideal property in minutes.",
  },
  {
    icon: TrendingUp,
    title:       "Market Insights",
    description: "Get data-driven pricing insights and neighborhood analytics for every listing.",
  },
  {
    icon: Users,
    title:       "Expert Agents",
    description: "Connect directly with verified, experienced agents who know your local market.",
  },
];

// ── Testimonials ───────────────────────────────────────────
const testimonials = [
  {
    name:    "Priya Sharma",
    role:    "First-time Buyer",
    city:    "Mumbai",
    rating:  5,
    quote:   "Twahir made finding our dream home so easy. The map view and filters helped us narrow down exactly what we were looking for within our budget.",
    avatar:  "PS",
  },
  {
    name:    "Rohan Mehta",
    role:    "Real Estate Agent",
    city:    "Bangalore",
    rating:  5,
    quote:   "As an agent, the dashboard gives me everything I need — lead tracking, inquiry management, and listing analytics all in one place.",
    avatar:  "RM",
  },
  {
    name:    "Anita Patel",
    role:    "Property Owner",
    city:    "Pune",
    rating:  5,
    quote:   "Listed my apartment and got serious inquiries within 48 hours. The approval process was smooth and the interface is incredibly user-friendly.",
    avatar:  "AP",
  },
];

// ── Main Landing Page ──────────────────────────────────────
export default async function LandingPage() {
  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();

  let dbUser = null;
  if (authUser) {
    const { data } = await supabase
      .from("users")
      .select("id, full_name, email, role, avatar_url")
      .eq("id", authUser.id)
      .single();
    dbUser = data;
  }

  return (
    <>
      <Navbar user={dbUser} />

      <main id="main-content">
        {/* ── Hero Section ──────────────────────────────────── */}
        <section
          className="relative min-h-screen flex items-center justify-center overflow-hidden"
          aria-label="Hero"
        >
          {/* Background */}
          <div className="absolute inset-0 bg-hero-gradient" aria-hidden="true" />
          <div className="absolute inset-0 opacity-20" aria-hidden="true">
            <div className="absolute top-1/4 -left-20 w-96 h-96 bg-accent-500 rounded-full blur-3xl animate-float" />
            <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-primary-300 rounded-full blur-3xl animate-float" style={{ animationDelay: "1.5s" }} />
          </div>

          {/* Grid pattern overlay */}
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: `linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)`,
              backgroundSize: "64px 64px",
            }}
            aria-hidden="true"
          />

          <div className="container relative z-10 text-center pt-32 pb-20">
            {/* Tag */}
            <div className="inline-flex items-center gap-2 glass-primary rounded-pill px-4 py-2 mb-8 animate-fade-in-up">
              <span className="w-2 h-2 bg-accent-400 rounded-full animate-pulse-soft" aria-hidden="true" />
              <span className="text-sm text-white/90 font-medium">India&apos;s Fastest Growing Property Platform</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-heading font-800 text-white mb-6 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
              Find Your{" "}
              <span className="relative inline-block">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent-400 to-cyan-300">
                  Perfect
                </span>
                <svg className="absolute -bottom-1 left-0 w-full" viewBox="0 0 300 12" aria-hidden="true">
                  <path d="M2 8 Q75 2 150 8 Q225 14 298 8" stroke="url(#underlineGrad)" strokeWidth="3" fill="none" strokeLinecap="round" />
                  <defs>
                    <linearGradient id="underlineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%"   stopColor="#60A5FA" />
                      <stop offset="100%" stopColor="#06B6D4" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
              {" "}Property
            </h1>

            <p className="text-lg md:text-xl text-white/75 mb-10 max-w-2xl mx-auto animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
              Discover thousands of verified residential and commercial properties for sale and rent — with interactive maps, detailed listings, and expert agents.
            </p>

            {/* Search Bar */}
            <div className="glass rounded-2xl p-3 max-w-3xl mx-auto mb-8 animate-fade-in-up shadow-glass" style={{ animationDelay: "0.3s" }}>
              <form
                action="/properties"
                method="GET"
                className="flex flex-col sm:flex-row gap-2"
                aria-label="Property search"
              >
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" aria-hidden="true" />
                  <input
                    id="hero-search"
                    type="text"
                    name="query"
                    placeholder="Search by city, locality, or project..."
                    className="input pl-10 bg-transparent border-0 focus:ring-0 text-gray-800 placeholder:text-gray-400"
                    aria-label="Search properties"
                  />
                </div>

                <select
                  name="listing_type"
                  className="input bg-transparent border-0 sm:border-l border-gray-200 sm:rounded-none text-gray-700 cursor-pointer px-4"
                  aria-label="Listing type"
                >
                  <option value="">Buy or Rent</option>
                  <option value="sale">Buy</option>
                  <option value="rent">Rent</option>
                </select>

                <select
                  name="property_type"
                  className="input bg-transparent border-0 sm:border-l border-gray-200 sm:rounded-none text-gray-700 cursor-pointer px-4"
                  aria-label="Property type"
                >
                  <option value="">Property Type</option>
                  <option value="apartment">Apartment</option>
                  <option value="villa">Villa</option>
                  <option value="plot">Plot</option>
                  <option value="commercial">Commercial</option>
                </select>

                <button
                  type="submit"
                  id="hero-search-btn"
                  className="btn btn-primary flex-shrink-0"
                  aria-label="Search properties"
                >
                  <Search className="w-5 h-5" aria-hidden="true" />
                  <span>Search</span>
                </button>
              </form>
            </div>

            {/* Quick Links */}
            <div className="flex flex-wrap items-center justify-center gap-3 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
              <span className="text-white/50 text-sm">Popular:</span>
              {[
                { href: "/properties?city=Mumbai",    label: "Mumbai" },
                { href: "/properties?city=Bangalore", label: "Bangalore" },
                { href: "/properties?city=Pune",      label: "Pune" },
                { href: "/properties?city=Delhi",     label: "Delhi" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="glass-primary text-white/80 hover:text-white text-sm px-3 py-1 rounded-pill transition-colors hover:bg-white/20"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Scroll indicator */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce-soft" aria-hidden="true">
            <div className="w-6 h-10 border-2 border-white/30 rounded-pill flex items-start justify-center pt-2">
              <div className="w-1.5 h-3 bg-white/50 rounded-full animate-float" />
            </div>
          </div>
        </section>

        {/* ── Stats Section ──────────────────────────────────── */}
        <section className="section-sm bg-white border-y border-gray-100" aria-label="Platform statistics">
          <div className="container">
            <ul className="grid grid-cols-2 lg:grid-cols-4 gap-6" role="list">
              {stats.map((stat) => (
                <li key={stat.label} className="flex flex-col items-center text-center p-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mb-3">
                    <stat.icon className="w-6 h-6 text-primary-500" aria-hidden="true" />
                  </div>
                  <span className="text-3xl font-heading font-700 text-primary-500">{stat.value}</span>
                  <span className="text-sm text-gray-500 mt-1">{stat.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Categories Section ─────────────────────────────── */}
        <section className="section bg-background" aria-label="Property categories">
          <div className="container">
            <div className="text-center mb-12">
              <span className="badge badge-accent mb-3">Browse by Type</span>
              <h2 className="text-3xl md:text-4xl font-heading font-700 text-gray-900 mb-4">
                Find What You&apos;re Looking For
              </h2>
              <p className="text-gray-500 max-w-xl mx-auto">
                From cozy apartments to sprawling villas and premium commercial spaces — we have it all.
              </p>
            </div>

            <ul className="grid grid-cols-2 lg:grid-cols-4 gap-4" role="list">
              {categories.map((cat) => (
                <li key={cat.type}>
                  <Link
                    href={`/properties?property_type=${cat.type}`}
                    id={`category-${cat.type}`}
                    className="card card-interactive group p-6 flex flex-col items-center text-center gap-4"
                    aria-label={`Browse ${cat.label} — ${cat.count} listings`}
                  >
                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${cat.color} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}>
                      <cat.icon className="w-8 h-8 text-white" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-heading font-600 text-gray-900 group-hover:text-primary-500 transition-colors">{cat.label}</h3>
                      <p className="text-sm text-gray-400 mt-0.5">{cat.count} listings</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary-500 group-hover:translate-x-1 transition-all" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Featured Properties ─────────────────────────────── */}
        <section className="section bg-white" aria-label="Featured properties">
          <div className="container">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-12 gap-4">
              <div>
                <span className="badge badge-primary mb-3">Featured Listings</span>
                <h2 className="text-3xl md:text-4xl font-heading font-700 text-gray-900">
                  Hand-Picked Properties
                </h2>
              </div>
              <Link href="/properties" className="btn btn-secondary group flex-shrink-0">
                View all properties
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </Link>
            </div>

            <Suspense
              fallback={
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <PropertyCardSkeleton key={i} />
                  ))}
                </div>
              }
            >
              <FeaturedProperties />
            </Suspense>
          </div>
        </section>

        {/* ── Why Choose Twahir ──────────────────────────────── */}
        <section className="section bg-background" aria-label="Why choose Twahir">
          <div className="container">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              {/* Left: Visual */}
              <div className="relative">
                <div className="relative w-full aspect-square max-w-md mx-auto">
                  {/* Background shape */}
                  <div className="absolute inset-0 bg-accent-gradient rounded-3xl opacity-10 rotate-6" aria-hidden="true" />
                  <div className="absolute inset-0 bg-primary-gradient rounded-3xl opacity-5 -rotate-3" aria-hidden="true" />

                  {/* Main visual */}
                  <div className="relative w-full h-full bg-hero-gradient rounded-3xl flex items-center justify-center overflow-hidden" aria-hidden="true">
                    <div className="absolute inset-0 opacity-20">
                      <div className="absolute top-8 left-8 w-32 h-32 bg-white rounded-2xl opacity-20" />
                      <div className="absolute bottom-8 right-8 w-24 h-24 bg-white rounded-xl opacity-15" />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-accent-500 rounded-full opacity-30 blur-2xl" />
                    </div>
                    <div className="relative text-center text-white p-8 animate-float">
                      <Building2 className="w-24 h-24 mx-auto mb-4 opacity-90" />
                      <p className="text-2xl font-heading font-700">Twahir</p>
                      <p className="text-white/70 text-sm">Real Estate Platform</p>
                    </div>
                  </div>

                  {/* Floating cards */}
                  <div className="absolute -left-8 top-1/4 glass rounded-xl p-3 shadow-glass animate-float" style={{ animationDelay: "0.5s" }}>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-success rounded-lg flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="text-xs font-600 text-gray-800">Property Verified</p>
                        <p className="text-xs text-gray-400">Bandra, Mumbai</p>
                      </div>
                    </div>
                  </div>

                  <div className="absolute -right-8 bottom-1/4 glass rounded-xl p-3 shadow-glass animate-float" style={{ animationDelay: "1s" }}>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-accent-500 rounded-lg flex items-center justify-center">
                        <TrendingUp className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="text-xs font-600 text-gray-800">Price Trend</p>
                        <p className="text-xs text-success">↑ 12% this month</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Features */}
              <div>
                <span className="badge badge-accent mb-4">Why Twahir</span>
                <h2 className="text-3xl md:text-4xl font-heading font-700 text-gray-900 mb-4">
                  A Smarter Way to Buy, Sell &amp; Rent
                </h2>
                <p className="text-gray-500 mb-8 leading-relaxed">
                  We&apos;re building the most transparent and efficient property marketplace in India, with tools that empower buyers, sellers, and agents alike.
                </p>

                <ul className="space-y-6" role="list">
                  {features.map((feature) => (
                    <li key={feature.title} className="flex gap-4">
                      <div className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                        <feature.icon className="w-5 h-5 text-primary-500" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-heading font-600 text-gray-900 mb-1">{feature.title}</h3>
                        <p className="text-sm text-gray-500 leading-relaxed">{feature.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="flex gap-3 mt-8">
                  <Link href="/properties" className="btn btn-primary">
                    Browse Properties
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link href="/register" className="btn btn-secondary">
                    List Your Property
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Testimonials ──────────────────────────────────── */}
        <section className="section bg-primary-900 text-white" aria-label="Customer testimonials">
          <div className="container">
            <div className="text-center mb-12">
              <span className="badge badge-accent mb-3">Testimonials</span>
              <h2 className="text-3xl md:text-4xl font-heading font-700 mb-4">
                Trusted by Thousands
              </h2>
              <p className="text-white/60 max-w-xl mx-auto">
                Hear from buyers, sellers, and agents who&apos;ve found success with Twahir.
              </p>
            </div>

            <ul className="grid grid-cols-1 md:grid-cols-3 gap-6" role="list">
              {testimonials.map((t) => (
                <li key={t.name} className="testimonial-card glass-dark rounded-2xl p-6">
                  {/* Stars */}
                  <div className="stars flex gap-1 mb-4" aria-label={`${t.rating} star rating`}>
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                    ))}
                  </div>

                  <p className="review-text text-sm leading-relaxed mb-6 italic">
                    &ldquo;{t.quote}&rdquo;
                  </p>

                  {/* Author */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-accent-gradient flex items-center justify-center text-white font-600 text-sm">
                      {t.avatar}
                    </div>
                    <div>
                      <p className="reviewer-name font-600 text-white text-sm">{t.name}</p>
                      <p className="reviewer-role text-xs">{t.role} · {t.city}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── CTA Section ───────────────────────────────────── */}
        <section className="section bg-background" aria-label="Call to action">
          <div className="container">
            <div className="relative bg-cta-gradient rounded-3xl p-12 md:p-16 text-center text-white overflow-hidden">
              {/* Decorative blobs */}
              <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full blur-3xl" aria-hidden="true" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent-400/20 rounded-full blur-3xl" aria-hidden="true" />

              <div className="relative z-10">
                <h2 className="text-3xl md:text-5xl font-heading font-700 mb-4">
                  Ready to Find Your<br />Dream Property?
                </h2>
                <p className="text-white/75 mb-8 max-w-lg mx-auto text-lg">
                  Join over 10,000 users who have found their perfect home with Twahir.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="/properties" id="cta-browse" className="btn btn-xl" style={{ background: "white", color: "#1A3C8B" }}>
                    Browse Properties
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </Link>
                  <Link href="/register" id="cta-register" className="btn btn-xl" style={{ background: "rgba(255,255,255,0.15)", color: "white", border: "1.5px solid rgba(255,255,255,0.3)" }}>
                    Create Free Account
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
