import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Eye, Home, MessageSquare, Clock, CheckCircle, Tag, PenTool, Trash2, ShieldAlert } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Agent Dashboard — Quantum Real Estate",
};

export default async function AgentDashboardPage() {
  const supabase = await createClient();

  // Get current auth session user
  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    redirect("/login");
  }

  // Get profile from public.users
  const { data: profile } = await supabase
    .from("users")
    .select("role, full_name, email, avatar_url")
    .eq("id", authUser.id)
    .single();

  if (!profile || profile.role !== "agent") {
    redirect("/");
  }

  // Get agent profile ID
  const { data: agentProfile } = await supabase
    .from("agent_profiles")
    .select("id")
    .eq("user_id", authUser.id)
    .single();

  if (!agentProfile) {
    redirect("/");
  }

  // Fetch properties listed by this agent
  const { data: properties, error: dbError } = await supabase
    .from("properties")
    .select(`
      id, title, property_type, listing_type, price, status, view_count, created_at,
      location:locations(city, state),
      images:property_images(image_url, is_primary)
    `)
    .eq("agent_id", agentProfile.id)
    .order("created_at", { ascending: false });

  // Calculate quick stats
  const totalListings = properties?.length || 0;
  const totalViews = properties?.reduce((sum, p) => sum + (p.view_count || 0), 0) || 0;
  const pendingApprovals = properties?.filter((p) => p.status === "pending").length || 0;
  const activeListings = properties?.filter((p) => p.status === "available").length || 0;

  return (
    <>
      <Navbar user={{ id: authUser.id, full_name: profile.full_name, email: profile.email, role: "agent", avatar_url: profile.avatar_url || undefined }} />

      <main className="min-h-screen bg-background pt-[var(--header-height)] pb-12">
        <div className="container py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-heading font-700 text-gray-900">Welcome, {profile.full_name}</h1>
              <p className="text-gray-500 text-sm mt-1">Manage your property listings, views, and details.</p>
            </div>
            <Link href="/agent/listings/new" className="btn btn-primary btn-lg flex-shrink-0 self-start md:self-auto">
              <Plus className="w-5 h-5" />
              List New Property
            </Link>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8" role="list">
            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-primary-500">
                <Home className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{totalListings}</span>
                <span className="text-xs text-gray-400">Total Listings</span>
              </div>
            </div>

            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-success">
                <Eye className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{totalViews.toLocaleString()}</span>
                <span className="text-xs text-gray-400">Total Views</span>
              </div>
            </div>

            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-warning">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{pendingApprovals}</span>
                <span className="text-xs text-gray-400">Pending Approval</span>
              </div>
            </div>

            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center text-green-600">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{activeListings}</span>
                <span className="text-xs text-gray-400">Active Listings</span>
              </div>
            </div>
          </div>

          {/* Properties Table Card */}
          <div className="card bg-white overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-heading font-600 text-gray-900">Your Listings</h2>
              <span className="badge badge-primary">{totalListings} total</span>
            </div>

            {totalListings === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <Home className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-lg font-semibold mb-1">No listings found</p>
                <p className="text-sm text-gray-400 mb-6">Create your first listing to start reaching buyers.</p>
                <Link href="/agent/listings/new" className="btn btn-primary">
                  List Property
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse" aria-label="Agent listings">
                  <thead>
                    <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                      <th className="py-4 px-6">Property</th>
                      <th className="py-4 px-6">Type</th>
                      <th className="py-4 px-6">Price</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6 text-center">Views</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {properties?.map((property) => {
                      const primaryImage =
                        (property.images as any[])?.find((img) => img.is_primary)?.image_url ||
                        (property.images as any[])?.[0]?.image_url;

                      const priceFormatted =
                        property.price >= 10_000_000
                          ? `₹${(property.price / 10_000_000).toFixed(2)} Cr`
                          : property.price >= 100_000
                          ? `₹${(property.price / 100_000).toFixed(1)} L`
                          : `₹${property.price.toLocaleString("en-IN")}`;

                      return (
                        <tr key={property.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden shrink-0 border border-gray-100">
                                {primaryImage ? (
                                  <img src={primaryImage} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-primary-300">
                                    <Home className="w-5 h-5" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <span className="font-semibold text-gray-900 block max-w-xs truncate">{property.title}</span>
                                <span className="text-xs text-gray-400 block">
                                  {((Array.isArray(property.location) ? property.location[0] : property.location) as any)?.city || "No City"},{" "}
                                  {((Array.isArray(property.location) ? property.location[0] : property.location) as any)?.state || ""}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6 capitalize">
                            <span className="block">{property.property_type}</span>
                            <span className="text-xs text-gray-400">For {property.listing_type}</span>
                          </td>
                          <td className="py-4 px-6 font-semibold text-primary-500">{priceFormatted}</td>
                          <td className="py-4 px-6">
                            <span
                              className={`badge ${
                                property.status === "available"
                                  ? "badge-success"
                                  : property.status === "pending"
                                  ? "badge-warning"
                                  : property.status === "sold"
                                  ? "badge-error"
                                  : "badge-primary"
                              }`}
                            >
                              {property.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-center font-medium text-gray-600">
                            {property.view_count || 0}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <div className="flex justify-end gap-2">
                              {/* Edit details */}
                              <Link
                                href={`/agent/listings/${property.id}/edit`}
                                className="btn btn-icon btn-ghost btn-sm text-gray-500 hover:text-accent-500"
                                title="Edit listing details"
                              >
                                <PenTool className="w-4 h-4" />
                              </Link>

                              {/* Manage status */}
                              {property.status !== "pending" && (
                                <button
                                  onClick={async () => {
                                    const nextStatus = property.status === "available" ? "sold" : "available";
                                    const confirmChange = confirm(`Are you sure you want to mark this listing as ${nextStatus}?`);
                                    if (confirmChange) {
                                      const res = await fetch(`/api/v1/properties/${property.id}/status`, {
                                        method: "PATCH",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ status: nextStatus }),
                                      });
                                      if (res.ok) {
                                        window.location.reload();
                                      } else {
                                        const d = await res.json();
                                        alert("Error: " + d.error);
                                      }
                                    }
                                  }}
                                  className="btn btn-icon btn-ghost btn-sm text-gray-500 hover:text-success"
                                  title="Toggle availability/sold"
                                >
                                  <Tag className="w-4 h-4" />
                                </button>
                              )}

                              {/* Delete */}
                              <button
                                onClick={async () => {
                                  const confirmDelete = confirm("Are you sure you want to delete this listing? This action cannot be undone.");
                                  if (confirmDelete) {
                                    const res = await fetch(`/api/v1/properties/${property.id}`, {
                                      method: "DELETE",
                                    });
                                    if (res.ok) {
                                      window.location.reload();
                                    } else {
                                      alert("Failed to delete property listing");
                                    }
                                  }
                                }}
                                className="btn btn-icon btn-ghost btn-sm text-gray-500 hover:text-error"
                                title="Delete listing"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
