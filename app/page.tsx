import Link from "next/link";
import { Suspense } from "react";
import {
  Search, MapPin, ArrowRight, Star, Shield, Zap,
  Building2, Home, Warehouse, TreePine, TrendingUp,
  Users, CheckCircle2, ChevronRight, Play, Heart,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";
import Hero3DWrapper from "@/components/home/Hero3DWrapper";
import FeaturedPropertyCard from "@/components/home/FeaturedPropertyCard";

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


interface PropertyImage {
  image_url: string;
  is_primary: boolean;
  display_order: number;
}

interface PropertyQueryResult {
  id: string;
  title: string;
  price: number;
  property_type: string;
  listing_type: string;
  status: string;
  bedrooms: number;
  bathrooms: number;
  area_sqft: number;
  location: { city: string; state: string } | null;
  images: PropertyImage[];
}

// ── Featured Properties Section (Server Component) ─────────
async function FeaturedProperties() {
  let properties: PropertyQueryResult[] | null = null;

  try {
    const supabase = await createClient();
    const { data } = await supabase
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

    properties = data as unknown as PropertyQueryResult[];
  } catch (error) {
    console.error("Failed to fetch featured properties:", error);
  }

  if (properties === null) {
    // Fallback if DB not connected yet
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <PropertyCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <Building2 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
        <p>Featured listings coming soon.</p>
      </div>
    );
  }

  const mapped = properties.map((p) => {
    const images = p.images || [];
    const primaryImage = images.find((i) => i.is_primary)?.image_url || images[0]?.image_url || null;
    return {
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
      primary_image: primaryImage,
    };
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {mapped.map((property) => (
        <FeaturedPropertyCard key={property.id} property={property} />
      ))}
    </div>
  );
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
    quote:   "Quantum Real Estate made finding our dream home so easy. The map view and filters helped us narrow down exactly what we were looking for within our budget.",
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
          {/* 3D Animated City skyline background */}
          <Hero3DWrapper />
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

          <div className="container relative z-10 pt-32 pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center text-center lg:text-left">
              {/* Left Column: Heading & Search Bar */}
              <div className="lg:col-span-7 flex flex-col items-center lg:items-start">
                {/* Tag */}
                <div className="inline-flex items-center gap-2 bg-primary-50 border border-primary-100 rounded-pill px-4 py-2 mb-8 animate-fade-in-up">
                  <span className="w-2 h-2 bg-primary-400 rounded-full animate-pulse-soft" aria-hidden="true" />
                  <span className="text-sm text-primary-700 font-medium">India&apos;s Fastest Growing Property Platform</span>
                </div>

                {/* Headline */}
                <h1 className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-heading font-800 text-gray-900 mb-6 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
                  Find Your{" "}
                  <span className="relative inline-block">
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-cyan-600">
                      Perfect
                    </span>
                    <svg className="absolute -bottom-1 left-0 w-full" viewBox="0 0 300 12" aria-hidden="true">
                      <path d="M2 8 Q75 2 150 8 Q225 14 298 8" stroke="url(#underlineGrad)" strokeWidth="3" fill="none" strokeLinecap="round" />
                      <defs>
                        <linearGradient id="underlineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%"   stopColor="#0097a7" />
                          <stop offset="100%" stopColor="#00bcd4" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </span>
                  {" "}Property
                </h1>

                <p className="text-lg text-gray-600 mb-10 max-w-2xl animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
                  Discover thousands of verified residential and commercial properties for sale and rent — with interactive maps, detailed listings, and expert agents.
                </p>

                {/* Search Bar */}
                <div className="w-full card bg-white p-3 max-w-3xl mb-8 animate-fade-in-up shadow-card" style={{ animationDelay: "0.3s" }}>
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
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
                  <span className="text-gray-500 text-sm">Popular:</span>
                  {[
                    { href: "/properties?city=Mumbai",    label: "Mumbai" },
                    { href: "/properties?city=Bangalore", label: "Bangalore" },
                    { href: "/properties?city=Pune",      label: "Pune" },
                    { href: "/properties?city=Delhi",     label: "Delhi" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="bg-white border border-gray-200 text-gray-700 text-xs font-medium px-3.5 py-1.5 rounded-full transition-all hover:border-primary-400 hover:text-primary-600 shadow-sm"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Right Column: Hero Image + Property Card */}
              <div className="lg:col-span-5 relative w-full flex justify-center lg:justify-end mt-12 lg:mt-0 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
                <div className="relative w-full max-w-md md:max-w-lg lg:max-w-full aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border border-white/10 group">
                  <img
                    src="/hero-villa.png"
                    alt="Luxury Villa"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  

                </div>
              </div>
            </div>
          </div>

          {/* Scroll indicator */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce-soft" aria-hidden="true">
            <div className="w-6 h-10 border-2 border-gray-300 rounded-pill flex items-start justify-center pt-2">
              <div className="w-1.5 h-3 bg-primary-500 rounded-full animate-float" />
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

        {/* ── Why Choose Quantum Real Estate ──────────────── */}
        <section className="section bg-background" aria-label="Why choose Quantum Real Estate">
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
                      <p className="text-2xl font-heading font-700">Quantum RE</p>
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
                <span className="badge badge-accent mb-4">Why Quantum RE</span>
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
        <section className="section bg-gray-100 text-gray-900 border-y border-gray-200/50" aria-label="Customer testimonials">
          <div className="container">
            <div className="text-center mb-12">
              <span className="badge badge-accent mb-3">Testimonials</span>
              <h2 className="text-3xl md:text-4xl font-heading font-700 mb-4 text-gray-900">
                Trusted by Thousands
              </h2>
              <p className="text-gray-500 max-w-xl mx-auto">
                Hear from buyers, sellers, and agents who&apos;ve found success with Quantum Real Estate.
              </p>
            </div>

            <ul className="grid grid-cols-1 md:grid-cols-3 gap-6" role="list">
              {testimonials.map((t) => (
                <li key={t.name} className="testimonial-card card p-6">
                  {/* Stars */}
                  <div className="stars flex gap-1 mb-4" aria-label={`${t.rating} star rating`}>
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-yellow-500 text-yellow-500" aria-hidden="true" />
                    ))}
                  </div>

                  <p className="review-text text-sm leading-relaxed mb-6 italic text-gray-600">
                    &ldquo;{t.quote}&rdquo;
                  </p>

                  {/* Author */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-accent-gradient flex items-center justify-center text-white font-600 text-sm">
                      {t.avatar}
                    </div>
                    <div>
                      <p className="reviewer-name font-600 text-gray-900 text-sm">{t.name}</p>
                      <p className="reviewer-role text-xs text-gray-500">{t.role} · {t.city}</p>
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
                  Join over 10,000 users who have found their perfect home with Quantum Real Estate.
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
