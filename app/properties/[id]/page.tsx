import { notFound } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PropertyGallery from "@/components/property/PropertyGallery";
import { createClient } from "@/lib/supabase/server";
import { MapPin, Phone, Mail, Award, Calendar, ShieldCheck, MessageSquare, Send } from "lucide-react";
import { formatPrice, formatDate, getPropertyTypeLabel, getListingTypeLabel } from "@/lib/utils";

export const metadata = {
  title: "Property Details — Twahir",
};

export default async function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: property, error } = await supabase
    .from("properties")
    .select(`
      id, agent_id, title, description, property_type, listing_type, price, status,
      bedrooms, bathrooms, area_sqft, furnishing, amenities, year_built, floor_number, total_floors, parking_spaces, created_at,
      location:locations(city, state, country, pincode, latitude, longitude),
      images:property_images(id, image_url, is_primary, display_order),
      agent:agent_profiles(
        id, license_no, experience_years, bio, rating,
        user:users(id, full_name, email, phone, avatar_url)
      )
    `)
    .eq("id", id)
    .single();

  if (error || !property) {
    notFound();
  }

  // Get current user session
  const { data: authData } = await supabase.auth.getUser();
  let dbUser = null;
  let isFavorite = false;

  if (authData?.user) {
    const { data: profile } = await supabase
      .from("users")
      .select("id, full_name, email, role, avatar_url")
      .eq("id", authData.user.id)
      .single();
    dbUser = profile;

    // Check if property is user favorite
    const { data: fav } = await supabase
      .from("favorites")
      .select("property_id")
      .eq("user_id", authData.user.id)
      .eq("property_id", id)
      .maybeSingle();
    isFavorite = !!fav;
  }

  const agent = property.agent as any;
  const agentUser = agent?.user as any;
  const location = property.location as any;

  return (
    <>
      <Navbar user={dbUser} />

      <main className="min-h-screen bg-background pt-[var(--header-height)] pb-16">
        {/* Upper Breadcrumbs / Basic details header */}
        <div className="bg-white border-b border-gray-100 py-6">
          <div className="container flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="badge badge-primary">{getPropertyTypeLabel(property.property_type)}</span>
                <span className="badge badge-accent">{getListingTypeLabel(property.listing_type)}</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-heading font-700 text-gray-900">{property.title}</h1>
              <p className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                <MapPin className="w-4 h-4 text-accent-500 shrink-0" />
                {location ? `${location.city}, ${location.state}, ${location.country} ${location.pincode || ""}` : "No Address"}
              </p>
            </div>

            <div className="text-left md:text-right shrink-0">
              <span className="text-xs text-gray-400 block font-semibold uppercase tracking-wider">Price</span>
              <span className="text-3xl font-heading font-700 text-primary-500">
                {formatPrice(property.price, "INR", false)}
              </span>
              <span className="text-xs text-gray-400 block mt-0.5">
                {property.area_sqft ? `₹ ${(property.price / property.area_sqft).toFixed(0)} / sq.ft` : ""}
              </span>
            </div>
          </div>
        </div>

        <div className="container py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* 1. Left: Main details */}
            <div className="lg:col-span-2 space-y-8">
              {/* Media gallery */}
              <div className="card p-4 bg-white">
                <PropertyGallery images={property.images as any[]} />
              </div>

              {/* Quick stats grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4" role="list">
                {property.bedrooms != null && (
                  <div className="card p-4 bg-white text-center">
                    <span className="text-xs text-gray-400 block">Bedrooms</span>
                    <span className="text-lg font-heading font-700 text-gray-800">{property.bedrooms} BHK</span>
                  </div>
                )}
                {property.bathrooms != null && (
                  <div className="card p-4 bg-white text-center">
                    <span className="text-xs text-gray-400 block">Bathrooms</span>
                    <span className="text-lg font-heading font-700 text-gray-800">{property.bathrooms} Bath</span>
                  </div>
                )}
                {property.area_sqft != null && (
                  <div className="card p-4 bg-white text-center">
                    <span className="text-xs text-gray-400 block">Super Area</span>
                    <span className="text-lg font-heading font-700 text-gray-800">{property.area_sqft.toLocaleString()} sq.ft</span>
                  </div>
                )}
                {property.furnishing && (
                  <div className="card p-4 bg-white text-center">
                    <span className="text-xs text-gray-400 block">Furnishing</span>
                    <span className="text-lg font-heading font-700 text-gray-800 capitalize">
                      {property.furnishing.replace("_", " ")}
                    </span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="card p-6 bg-white space-y-4">
                <h2 className="text-lg font-heading font-600 text-gray-900 border-b border-gray-100 pb-3">Description</h2>
                <div className="prose text-gray-600 text-sm leading-relaxed whitespace-pre-line">
                  {property.description || "No description provided for this listing."}
                </div>
              </div>

              {/* Amenities */}
              {property.amenities && property.amenities.length > 0 && (
                <div className="card p-6 bg-white space-y-4">
                  <h2 className="text-lg font-heading font-600 text-gray-900 border-b border-gray-100 pb-3">Amenities</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {property.amenities.map((amenity: string) => (
                      <div key={amenity} className="flex items-center gap-2 text-sm text-gray-700 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                        <div className="w-2 h-2 rounded-full bg-accent-500 shrink-0" />
                        <span>{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Location details Map preview */}
              <div className="card p-6 bg-white space-y-4">
                <h2 className="text-lg font-heading font-600 text-gray-900 border-b border-gray-100 pb-3">Location on Map</h2>
                <div className="w-full h-64 rounded-xl bg-gray-50 border border-gray-100 relative overflow-hidden flex flex-col items-center justify-center">
                  <div className="absolute inset-0 bg-blue-50/20 opacity-50" style={{
                    backgroundImage: "radial-gradient(circle, #E5E7EB 10%, transparent 11%)",
                    backgroundSize: "12px 12px"
                  }} />
                  <MapPin className="w-10 h-10 text-error shrink-0 animate-bounce" />
                  <span className="text-sm font-semibold text-gray-800 mt-2">Mapbox Map View</span>
                  {location?.latitude && location?.longitude ? (
                    <span className="text-xs text-gray-400 font-mono mt-1">
                      Lat: {location.latitude} · Lng: {location.longitude}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400 mt-1">Coordinates not provided. City map shown.</span>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Right: Agent Contact / Action Sidebar */}
            <div className="space-y-6">
              {/* Agent profile card */}
              {agent && (
                <div className="card p-6 bg-white border border-gray-200">
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Listed By Agent</h3>
                  <div className="flex items-center gap-4 mb-4">
                    {agentUser?.avatar_url ? (
                      <img src={agentUser.avatar_url} alt="" className="w-14 h-14 rounded-full object-cover border border-gray-100" />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-accent-gradient flex items-center justify-center text-white text-lg font-bold">
                        {agentUser?.full_name[0]?.toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h4 className="font-heading font-600 text-gray-900 text-base">{agentUser?.full_name}</h4>
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                        <Award className="w-3.5 h-3.5 text-accent-500" />
                        {agent.experience_years} Years Experience
                      </p>
                    </div>
                  </div>

                  {agent.bio && (
                    <p className="text-xs text-gray-500 leading-relaxed italic bg-gray-50 p-3 rounded-lg border border-gray-100 mb-4">
                      &ldquo;{agent.bio}&rdquo;
                    </p>
                  )}

                  <div className="space-y-2 text-sm text-gray-600">
                    {agentUser?.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <a href={`tel:${agentUser.phone}`} className="hover:underline">{agentUser.phone}</a>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <a href={`mailto:${agentUser.email}`} className="hover:underline truncate">{agentUser.email}</a>
                    </div>
                  </div>
                </div>
              )}

              {/* Inquiry Action Form (Buyer journey contact form) */}
              <div className="card p-6 bg-white border border-gray-200 space-y-4">
                <h3 className="font-heading font-600 text-gray-900 text-base flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary-500" /> Send Inquiry
                </h3>
                <p className="text-xs text-gray-500">Interested in this property? Leave a message and the agent will get back to you.</p>

                {dbUser ? (
                  <form
                    action={async (formData) => {
                      "use server";
                      const message = formData.get("message") as string;
                      if (!message) return;

                      const supabaseServer = await createClient();
                      
                      // Submit inquiry
                      const { error: inquiryError } = await supabaseServer
                        .from("inquiries")
                        .insert({
                          user_id: dbUser.id,
                          property_id: id,
                          agent_id: property.agent_id,
                          message,
                        });

                      if (inquiryError) {
                        console.error("Failed to submit inquiry:", inquiryError.message);
                      }
                    }}
                    className="space-y-3"
                  >
                    <div>
                      <label htmlFor="inquiry-message" className="sr-only">Message</label>
                      <textarea
                        id="inquiry-message"
                        name="message"
                        rows={4}
                        required
                        className="input text-sm h-auto resize-none"
                        placeholder="Hello, I am interested in this property and would like to arrange a callback."
                      />
                    </div>
                    <button type="submit" className="btn btn-primary w-full flex items-center justify-center gap-2">
                      <Send className="w-4 h-4" /> Send Message
                    </button>
                  </form>
                ) : (
                  <div className="p-4 bg-gray-50 rounded-lg text-center border border-dashed border-gray-200">
                    <p className="text-xs text-gray-500 mb-3">You must be signed in to send inquiries.</p>
                    <Link href={`/login?redirectTo=/properties/${id}`} className="btn btn-secondary btn-sm w-full">
                      Sign in to Inquire
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
