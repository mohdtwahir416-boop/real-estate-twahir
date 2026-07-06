import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";
import { MapPin, Search, List, Home } from "lucide-react";
import { formatPrice } from "@/lib/utils";

export const metadata = {
  title: "Interactive Map View — Twahir",
};

export default async function MapPage() {
  const supabase = await createClient();

  // Fetch properties with location details
  const { data: properties } = await supabase
    .from("properties")
    .select(`
      id, title, price, property_type, listing_type, status,
      location:locations(city, state, latitude, longitude),
      images:property_images(image_url, is_primary)
    `)
    .eq("status", "available");

  // Get current user session
  const { data: authData } = await supabase.auth.getUser();
  let dbUser = null;
  if (authData?.user) {
    const { data } = await supabase
      .from("users")
      .select("id, full_name, email, role, avatar_url")
      .eq("id", authData.user.id)
      .single();
    dbUser = data;
  }

  return (
    <>
      <Navbar user={dbUser} />

      <main className="h-screen pt-[var(--header-height)] flex flex-col md:flex-row overflow-hidden">
        {/* Left Side: Property Cards List */}
        <section className="w-full md:w-[400px] bg-white border-r border-gray-100 flex flex-col shrink-0 h-full overflow-y-auto" aria-label="Properties list">
          <div className="p-4 border-b border-gray-100 sticky top-0 bg-white z-10">
            <h1 className="text-xl font-heading font-700 text-gray-900 mb-2">Properties on Map</h1>
            <div className="flex gap-2">
              <Link href="/properties" className="btn btn-secondary btn-sm w-full flex items-center justify-center gap-1.5">
                <List className="w-4 h-4" /> Switch to List View
              </Link>
            </div>
          </div>

          <div className="divide-y divide-gray-100 p-4 space-y-4">
            {properties && properties.length > 0 ? (
              properties.map((property) => {
                const primaryImage =
                  (property.images as any[])?.find((img) => img.is_primary)?.image_url ||
                  (property.images as any[])?.[0]?.image_url;

                const location = property.location as any;

                return (
                  <Link
                    key={property.id}
                    href={`/properties/${property.id}`}
                    className="flex gap-3 hover:bg-gray-50/50 p-2.5 rounded-xl border border-gray-100 transition-colors group block"
                  >
                    <div className="w-20 h-20 rounded-lg bg-gray-100 overflow-hidden shrink-0 border border-gray-100">
                      {primaryImage ? (
                        <img src={primaryImage} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-primary-300">
                          <Home className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase font-bold text-accent-500 block mb-0.5">{property.listing_type}</span>
                      <h2 className="font-heading font-600 text-sm text-gray-900 line-clamp-1 group-hover:text-primary-500 transition-colors">
                        {property.title}
                      </h2>
                      <span className="text-xs text-gray-400 block mt-0.5">
                        {location?.city}, {location?.state}
                      </span>
                      <span className="text-sm font-semibold text-primary-500 block mt-1">
                        {formatPrice(property.price, "INR", true)}
                      </span>
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="text-center py-12 text-gray-500">
                <p className="font-semibold text-sm">No properties found</p>
              </div>
            )}
          </div>
        </section>

        {/* Right Side: Interactive Map Grid */}
        <section className="flex-1 bg-gray-100 h-full relative" aria-label="Interactive map">
          {/* Mapbox Container Placeholder */}
          <div className="w-full h-full relative flex flex-col items-center justify-center">
            <div className="absolute inset-0 bg-blue-50/20 opacity-50" style={{
              backgroundImage: "radial-gradient(circle, #E5E7EB 10%, transparent 11%)",
              backgroundSize: "12px 12px"
            }} />
            
            {/* Mock pins shown on map */}
            <div className="absolute top-1/3 left-1/3 p-2 bg-white rounded-lg shadow-md border border-gray-100 flex items-center gap-1.5 animate-float">
              <MapPin className="w-4 h-4 text-error" />
              <span className="text-xs font-semibold text-gray-800">₹ 2.5 Cr</span>
            </div>

            <div className="absolute bottom-1/3 right-1/4 p-2 bg-white rounded-lg shadow-md border border-gray-100 flex items-center gap-1.5 animate-float" style={{ animationDelay: "1s" }}>
              <MapPin className="w-4 h-4 text-error" />
              <span className="text-xs font-semibold text-gray-800">₹ 85 L</span>
            </div>

            <MapPin className="w-12 h-12 text-error shrink-0 animate-bounce" />
            <h2 className="text-lg font-heading font-700 text-gray-900 mt-2">Mapbox Map Canvas</h2>
            <p className="text-sm text-gray-500 max-w-sm text-center mt-1 px-4">
              Displays geo-markers for all available listings side-by-side with descriptions.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
