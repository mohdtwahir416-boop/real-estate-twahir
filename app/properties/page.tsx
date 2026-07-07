import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PropertyCard from "@/components/property/PropertyCard";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { Search, MapPin, SlidersHorizontal, Grid, Map } from "lucide-react";

export const metadata = {
  title: "Search Properties — Twahir",
  description: "Browse verified residential and commercial properties for sale and rent.",
};

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  
  // Extract parameters
  const query = (params.query as string) || "";
  const city = (params.city as string) || "";
  const propertyType = (params.property_type as string) || "";
  const listingType = (params.listing_type as string) || "";
  const minPrice = (params.min_price as string) || "";
  const maxPrice = (params.max_price as string) || "";
  const bedrooms = (params.bedrooms as string) || "";
  const page = parseInt((params.page as string) || "1");
  const pageSize = 12;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const supabase = await createClient();

  // Get current user for favorite indication
  const { data: authData } = await supabase.auth.getUser();
  let dbUser = null;
  let userFavorites: string[] = [];

  if (authData?.user) {
    const { data: profile } = await supabase
      .from("users")
      .select("id, full_name, email, role, avatar_url")
      .eq("id", authData.user.id)
      .single();
    dbUser = profile;

    // Fetch user favorites
    const { data: favs } = await supabase
      .from("favorites")
      .select("property_id")
      .eq("user_id", authData.user.id);
    if (favs) {
      userFavorites = favs.map((f) => f.property_id);
    }
  }

  // Build query
  let queryBuilder = supabase
    .from("properties")
    .select(
      `
      id, title, price, property_type, listing_type, status, bedrooms, bathrooms, area_sqft, furnishing,
      location:locations(city, state),
      images:property_images(image_url, is_primary)
    `,
      { count: "exact" }
    )
    .eq("status", "available");

  // Apply filters
  if (propertyType) queryBuilder = queryBuilder.eq("property_type", propertyType);
  if (listingType) queryBuilder = queryBuilder.eq("listing_type", listingType);
  if (minPrice) queryBuilder = queryBuilder.gte("price", parseFloat(minPrice));
  if (maxPrice) queryBuilder = queryBuilder.lte("price", parseFloat(maxPrice));
  if (bedrooms) queryBuilder = queryBuilder.eq("bedrooms", parseInt(bedrooms));
  
  if (city) {
    // If city filter, query with locations inner join
    queryBuilder = supabase
      .from("properties")
      .select(
        `
        id, title, price, property_type, listing_type, status, bedrooms, bathrooms, area_sqft, furnishing,
        location:locations!inner(city, state),
        images:property_images(image_url, is_primary)
      `,
        { count: "exact" }
      )
      .eq("status", "available");

    if (propertyType) queryBuilder = queryBuilder.eq("property_type", propertyType);
    if (listingType) queryBuilder = queryBuilder.eq("listing_type", listingType);
    if (minPrice) queryBuilder = queryBuilder.gte("price", parseFloat(minPrice));
    if (maxPrice) queryBuilder = queryBuilder.lte("price", parseFloat(maxPrice));
    if (bedrooms) queryBuilder = queryBuilder.eq("bedrooms", parseInt(bedrooms));
    
    queryBuilder = queryBuilder.ilike("locations.city", `%${city}%`);
  }

  if (query) {
    queryBuilder = queryBuilder.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
  }

  // Fetch data
  const { data: properties, count, error } = await queryBuilder
    .order("created_at", { ascending: false })
    .range(from, to);

  const totalPages = count ? Math.ceil(count / pageSize) : 0;

  return (
    <>
      <Navbar user={dbUser} />

      <main className="min-h-screen bg-background pt-[var(--header-height)]">
        {/* Search header banner */}
        <div className="bg-primary-900 py-10 text-white">
          <div className="container">
            <h1 className="text-3xl font-heading font-700 mb-2">Search Properties</h1>
            <p className="text-white/60 text-sm">Find your perfect apartment, villa, commercial space or plot.</p>
          </div>
        </div>

        <div className="container py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* 1. Filters Sidebar */}
            <aside className="lg:col-span-1 bg-white card p-6 h-fit sticky top-24">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <h2 className="text-md font-heading font-600 text-gray-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4.5 h-4.5 text-primary-500" /> Filters
                </h2>
                <Link href="/properties" className="text-xs text-accent-500 hover:text-accent-600 font-semibold">
                  Clear All
                </Link>
              </div>

              <form action="/properties" method="GET" className="space-y-5">
                {/* Keyword Search */}
                <div>
                  <label htmlFor="search-keyword" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    Keyword Search
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      id="search-keyword"
                      type="text"
                      name="query"
                      defaultValue={query}
                      className="input pl-9 text-sm"
                      placeholder="e.g. Bandra, Pool"
                    />
                  </div>
                </div>

                {/* Location Search */}
                <div>
                  <label htmlFor="search-city" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    City
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      id="search-city"
                      type="text"
                      name="city"
                      defaultValue={city}
                      className="input pl-9 text-sm"
                      placeholder="e.g. Mumbai"
                    />
                  </div>
                </div>

                {/* Listing Type */}
                <div>
                  <label htmlFor="search-listing-type" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    Listing Type
                  </label>
                  <select
                    id="search-listing-type"
                    name="listing_type"
                    defaultValue={listingType}
                    className="input text-sm"
                  >
                    <option value="">Buy or Rent</option>
                    <option value="sale">For Sale (Buy)</option>
                    <option value="rent">For Rent</option>
                  </select>
                </div>

                {/* Property Type */}
                <div>
                  <label htmlFor="search-property-type" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    Property Type
                  </label>
                  <select
                    id="search-property-type"
                    name="property_type"
                    defaultValue={propertyType}
                    className="input text-sm"
                  >
                    <option value="">Any Type</option>
                    <option value="apartment">Apartment</option>
                    <option value="villa">Villa</option>
                    <option value="plot">Plot</option>
                    <option value="commercial">Commercial</option>
                  </select>
                </div>

                {/* Price Range */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    Price Range (₹)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      name="min_price"
                      defaultValue={minPrice}
                      placeholder="Min"
                      className="input text-sm"
                      aria-label="Minimum price"
                    />
                    <input
                      type="number"
                      name="max_price"
                      defaultValue={maxPrice}
                      placeholder="Max"
                      className="input text-sm"
                      aria-label="Maximum price"
                    />
                  </div>
                </div>

                {/* Bedrooms */}
                <div>
                  <label htmlFor="search-bedrooms" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                    Bedrooms (BHK)
                  </label>
                  <select
                    id="search-bedrooms"
                    name="bedrooms"
                    defaultValue={bedrooms}
                    className="input text-sm"
                  >
                    <option value="">Any</option>
                    <option value="1">1 BHK</option>
                    <option value="2">2 BHK</option>
                    <option value="3">3 BHK</option>
                    <option value="4">4 BHK+</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-primary w-full">
                  Apply Filters
                </button>
              </form>
            </aside>

            {/* 2. Results Grid */}
            <div className="lg:col-span-3">
              {/* Toolbar */}
              <div className="flex items-center justify-between mb-6">
                <span className="text-sm text-gray-500 font-medium">
                  Showing <span className="text-gray-900 font-semibold">{properties?.length || 0}</span> of{" "}
                  <span className="text-gray-900 font-semibold">{count || 0}</span> properties
                </span>
                <div className="flex gap-2">
                  <Link
                    href="/map"
                    className="btn btn-secondary btn-sm flex items-center gap-1 text-xs"
                    title="Map View"
                  >
                    <Map className="w-4 h-4" /> Map View
                  </Link>
                </div>
              </div>

              {/* Grid */}
              {properties && properties.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {properties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={{
                        ...property,
                        location: property.location as any,
                        images: property.images as any
                      }}
                      isFavorite={userFavorites.includes(property.id)}
                      onFavoriteToggle={async (e) => {
                        e.preventDefault();
                        if (!dbUser) {
                          alert("Please log in to save favorites");
                          return;
                        }
                        const isFav = userFavorites.includes(property.id);
                        const method = isFav ? "DELETE" : "POST";
                        const res = await fetch("/api/v1/favorites", {
                          method,
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ property_id: property.id }),
                        });
                        if (res.ok) {
                          window.location.reload();
                        }
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="card p-12 bg-white text-center text-gray-500">
                  <Search className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <h3 className="text-lg font-heading font-600 text-gray-900 mb-1">No matching properties found</h3>
                  <p className="text-sm text-gray-400">Try loosening your filter settings to discover more properties.</p>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-12">
                  {page > 1 && (
                    <Link
                      href={`/properties?${new URLSearchParams({
                        ...params,
                        page: String(page - 1),
                      } as any).toString()}`}
                      className="btn btn-secondary text-sm px-4 py-2"
                    >
                      Previous
                    </Link>
                  )}
                  {Array.from({ length: totalPages }).map((_, i) => {
                    const pageNum = i + 1;
                    return (
                      <Link
                        key={pageNum}
                        href={`/properties?${new URLSearchParams({
                          ...params,
                          page: String(pageNum),
                        } as any).toString()}`}
                        className={cn(
                          "btn text-sm px-3.5 py-2",
                          page === pageNum ? "btn-primary" : "btn-secondary"
                        )}
                      >
                        {pageNum}
                      </Link>
                    );
                  })}
                  {page < totalPages && (
                    <Link
                      href={`/properties?${new URLSearchParams({
                        ...params,
                        page: String(page + 1),
                      } as any).toString()}`}
                      className="btn btn-secondary text-sm px-4 py-2"
                    >
                      Next
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
