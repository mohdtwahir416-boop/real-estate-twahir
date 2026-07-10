import Link from "next/link";
import { redirect } from "next/navigation";
import { Heart, MessageSquare, User, Eye, Home, Clock, Phone, Mail } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PropertyCard from "@/components/property/PropertyCard";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";

export const metadata = {
  title: "Buyer Dashboard — Quantum Real Estate",
};

export default async function BuyerDashboardPage() {
  const supabase = await createClient();

  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    redirect("/login");
  }

  // Get user profile details
  const { data: profile } = await supabase
    .from("users")
    .select("role, full_name, email, phone, avatar_url")
    .eq("id", authUser.id)
    .single();

  if (!profile) {
    redirect("/login");
  }

  // If user is agent, redirect to agent dashboard
  if (profile.role === "agent") {
    redirect("/agent/dashboard");
  }
  // If user is admin, redirect to admin dashboard
  if (profile.role === "admin") {
    redirect("/admin/dashboard");
  }

  // Fetch buyer's favorites
  const { data: favorites } = await supabase
    .from("favorites")
    .select(`
      created_at,
      property:properties(
        id, title, price, property_type, listing_type, status, bedrooms, bathrooms, area_sqft,
        location:locations(city, state),
        images:property_images(image_url, is_primary)
      )
    `)
    .eq("user_id", authUser.id);

  // Fetch buyer's inquiries
  const { data: inquiries } = await supabase
    .from("inquiries")
    .select(`
      id, message, status, reply, replied_at, created_at,
      property:properties(id, title, price),
      agent:agent_profiles(
        user:users(full_name, email, phone)
      )
    `)
    .eq("user_id", authUser.id)
    .order("created_at", { ascending: false });

  const favCount = favorites?.length || 0;
  const inquiryCount = inquiries?.length || 0;

  return (
    <>
      <Navbar user={{ id: authUser.id, full_name: profile.full_name, email: profile.email, role: "user", avatar_url: profile.avatar_url || undefined }} />

      <main className="min-h-screen bg-background pt-[var(--header-height)] pb-16">
        <div className="container py-8">
          {/* Welcome Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-heading font-700 text-gray-900">Buyer Dashboard</h1>
              <p className="text-gray-500 text-sm mt-1">Manage your saved properties and inquiries.</p>
            </div>
            <div className="flex gap-2">
              <Link href="/properties" className="btn btn-primary">
                Browse Properties
              </Link>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8" role="list">
            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center text-red-500">
                <Heart className="w-6 h-6 fill-red-500 text-red-500" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{favCount}</span>
                <span className="text-xs text-gray-400">Saved Favorites</span>
              </div>
            </div>

            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-primary-500">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{inquiryCount}</span>
                <span className="text-xs text-gray-400">Submitted Inquiries</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* 1. Favorites Panel (Left) */}
            <div className="lg:col-span-2 space-y-6">
              <div className="card bg-white p-6">
                <h2 className="text-lg font-heading font-600 text-gray-900 mb-6 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-500 fill-red-500" /> Your Favorites ({favCount})
                </h2>

                {favCount === 0 ? (
                  <div className="text-center py-12 text-gray-500 border-2 border-dashed border-gray-100 rounded-xl">
                    <Heart className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                    <p className="font-semibold text-sm mb-1">No favorites saved yet</p>
                    <p className="text-xs text-gray-400">Start browsing properties to save your favorites.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {favorites?.map((fav: any) => {
                      if (!fav.property) return null;
                      return (
                        <PropertyCard
                          key={fav.property.id}
                          property={{
                            ...fav.property,
                            location: fav.property.location as any,
                            images: fav.property.images as any
                          }}
                          isFavorite={true}
                          onFavoriteToggle={async (e) => {
                            e.preventDefault();
                            const res = await fetch("/api/v1/favorites", {
                              method: "DELETE",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ property_id: fav.property.id }),
                            });
                            if (res.ok) {
                              window.location.reload();
                            }
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 2. Inquiries Tracker (Right) */}
            <div className="space-y-6">
              <div className="card bg-white p-6">
                <h2 className="text-lg font-heading font-600 text-gray-900 mb-6 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary-500" /> Recent Inquiries ({inquiryCount})
                </h2>

                {inquiryCount === 0 ? (
                  <div className="text-center py-12 text-gray-500 border-2 border-dashed border-gray-100 rounded-xl">
                    <MessageSquare className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                    <p className="font-semibold text-sm mb-1">No inquiries submitted</p>
                    <p className="text-xs text-gray-400">Send a message to an agent on any listing page.</p>
                  </div>
                ) : (
                  <div className="space-y-4" role="list">
                    {inquiries?.map((inquiry: any) => {
                      const agent = inquiry.agent?.user;
                      return (
                        <div key={inquiry.id} className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-3">
                          <div className="flex items-center justify-between">
                            <Link href={`/properties/${inquiry.property?.id}`} className="font-semibold text-sm text-gray-900 hover:text-accent-500 hover:underline line-clamp-1">
                              {inquiry.property?.title}
                            </Link>
                            <span className={`badge text-[10px] ${
                              inquiry.status === "new" ? "badge-warning" : "badge-success"
                            }`}>
                              {inquiry.status}
                            </span>
                          </div>

                          <p className="text-xs text-gray-600 bg-white p-2.5 rounded border border-gray-100 italic">
                            &ldquo;{inquiry.message}&rdquo;
                          </p>

                          {inquiry.reply ? (
                            <div className="bg-blue-50/30 p-2.5 rounded border border-blue-50 space-y-1">
                              <span className="text-[10px] font-bold text-accent-600 uppercase tracking-wider block">Agent Reply</span>
                              <p className="text-xs text-gray-700 italic">&ldquo;{inquiry.reply}&rdquo;</p>
                            </div>
                          ) : (
                            <span className="text-[10px] text-gray-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" /> Awaiting Agent Response
                            </span>
                          )}

                          {agent && (
                            <div className="pt-2 border-t border-gray-100 flex flex-col gap-1 text-[11px] text-gray-500">
                              <span className="font-bold text-gray-600">{agent.full_name} (Agent)</span>
                              {agent.phone && (
                                <a href={`tel:${agent.phone}`} className="hover:underline flex items-center gap-1">
                                  <Phone className="w-3 h-3 text-gray-400" /> {agent.phone}
                                </a>
                              )}
                              <a href={`mailto:${agent.email}`} className="hover:underline flex items-center gap-1">
                                <Mail className="w-3 h-3 text-gray-400" /> {agent.email}
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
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
