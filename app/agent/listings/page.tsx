import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Plus, Eye, Edit3, Trash2, Clock, CheckCircle, XCircle,
  Home, BarChart3, DollarSign, MapPin,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";
import { formatPrice, getPropertyTypeLabel, formatDate } from "@/lib/utils";

export const metadata = {
  title: "My Listings — Quantum Real Estate Agent",
  description: "Manage your property listings on Quantum Real Estate.",
};

const STATUS_STYLES: Record<string, { label: string; className: string; Icon: React.ElementType }> = {
  available: { label: "Live", className: "text-green-700 bg-green-50 border-green-200", Icon: CheckCircle },
  pending:   { label: "Pending Review", className: "text-yellow-700 bg-yellow-50 border-yellow-200", Icon: Clock },
  sold:      { label: "Sold", className: "text-blue-700 bg-blue-50 border-blue-200", Icon: CheckCircle },
  rented:    { label: "Rented", className: "text-purple-700 bg-purple-50 border-purple-200", Icon: CheckCircle },
};

export default async function AgentListingsPage() {
  const supabase = await createClient();

  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    redirect("/login");
  }

  // Fetch user profile
  const { data: profile } = await supabase
    .from("users")
    .select("role, full_name, email, avatar_url")
    .eq("id", authUser.id)
    .single();

  if (!profile || (profile.role !== "agent" && profile.role !== "admin")) {
    redirect("/dashboard");
  }

  // Fetch agent profile
  const { data: agentProfile } = await supabase
    .from("agent_profiles")
    .select("id")
    .eq("user_id", authUser.id)
    .single();

  // Fetch all properties for this agent
  const { data: properties } = await supabase
    .from("properties")
    .select(`
      id, title, description, property_type, listing_type, status, price,
      bedrooms, bathrooms, area_sqft, is_featured, view_count, created_at, updated_at,
      location:locations(city, state, country),
      images:property_images(image_url, is_primary),
      _count_inquiries:inquiries(count)
    `)
    .eq("agent_id", agentProfile?.id ?? "")
    .order("created_at", { ascending: false });

  // Stats
  const totalProperties = properties?.length ?? 0;
  const liveProperties = properties?.filter((p) => p.status === "available").length ?? 0;
  const pendingProperties = properties?.filter((p) => p.status === "pending").length ?? 0;
  const totalViews = properties?.reduce((sum, p) => sum + (p.view_count ?? 0), 0) ?? 0;

  const stats = [
    { label: "Total Listings", value: totalProperties, Icon: Home, color: "text-blue-600 bg-blue-50" },
    { label: "Live", value: liveProperties, Icon: CheckCircle, color: "text-green-600 bg-green-50" },
    { label: "Pending Review", value: pendingProperties, Icon: Clock, color: "text-yellow-600 bg-yellow-50" },
    { label: "Total Views", value: totalViews.toLocaleString(), Icon: Eye, color: "text-purple-600 bg-purple-50" },
  ];

  return (
    <>
      <Navbar
        user={{
          id: authUser.id,
          full_name: profile.full_name,
          email: profile.email,
          role: profile.role as "agent" | "admin",
          avatar_url: profile.avatar_url || undefined,
        }}
      />

      <main className="min-h-screen bg-background pt-[var(--header-height)] pb-16">
        <div className="container py-8">
          {/* Page Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-heading font-700 text-gray-900">My Listings</h1>
              <p className="text-gray-500 text-sm mt-1">Manage all your property listings in one place.</p>
            </div>
            <Link href="/agent/listings/new" className="btn btn-primary">
              <Plus className="w-4 h-4" />
              Add New Listing
            </Link>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {stats.map(({ label, value, Icon, color }) => (
              <div key={label} className="card p-5 bg-white flex items-center gap-4">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-2xl font-heading font-700 text-gray-900">{value}</p>
                  <p className="text-xs text-gray-500">{label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Listings Table */}
          {!properties || properties.length === 0 ? (
            <div className="card p-12 bg-white text-center">
              <Home className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h2 className="text-xl font-heading font-600 text-gray-700 mb-2">No listings yet</h2>
              <p className="text-gray-500 text-sm mb-6">
                Create your first listing to start attracting buyers.
              </p>
              <Link href="/agent/listings/new" className="btn btn-primary">
                <Plus className="w-4 h-4" />
                Create Listing
              </Link>
            </div>
          ) : (
            <div className="card bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/50">
                      <th className="text-left px-5 py-4 font-medium text-gray-600">Property</th>
                      <th className="text-left px-4 py-4 font-medium text-gray-600">Price</th>
                      <th className="text-left px-4 py-4 font-medium text-gray-600">Status</th>
                      <th className="text-left px-4 py-4 font-medium text-gray-600">Views</th>
                      <th className="text-left px-4 py-4 font-medium text-gray-600">Listed</th>
                      <th className="text-right px-5 py-4 font-medium text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {properties.map((property) => {
                      const primaryImage = property.images?.find((i: any) => i.is_primary)?.image_url
                        ?? property.images?.[0]?.image_url;
                      const statusInfo = STATUS_STYLES[property.status] ?? STATUS_STYLES.pending;
                      const StatusIcon = statusInfo.Icon as any;

                      return (
                        <tr key={property.id} className="hover:bg-gray-50/50 transition-colors">
                          {/* Property info */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-14 h-14 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                                {primaryImage ? (
                                  <img
                                    src={primaryImage}
                                    alt={property.title}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Home className="w-6 h-6 text-gray-300" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-gray-900 truncate max-w-[200px]">
                                  {property.title}
                                </p>
                                <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  {(property.location as any)?.city}, {(property.location as any)?.state}
                                </p>
                                <p className="text-xs text-gray-400 mt-0.5">
                                  {getPropertyTypeLabel(property.property_type)} · {property.listing_type === "sale" ? "For Sale" : "For Rent"}
                                  {property.is_featured && (
                                    <span className="ml-2 text-yellow-600 font-medium">⭐ Featured</span>
                                  )}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Price */}
                          <td className="px-4 py-4">
                            <span className="font-medium text-gray-900">
                              {formatPrice(property.price, "INR", true)}
                            </span>
                            {property.listing_type === "rent" && (
                              <span className="text-xs text-gray-400">/mo</span>
                            )}
                          </td>

                          {/* Status badge */}
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${statusInfo.className}`}
                            >
                              <StatusIcon className="w-3 h-3" />
                              {statusInfo.label}
                            </span>
                          </td>

                          {/* Views */}
                          <td className="px-4 py-4">
                            <span className="flex items-center gap-1 text-gray-600">
                              <Eye className="w-4 h-4 text-gray-400" />
                              {(property.view_count ?? 0).toLocaleString()}
                            </span>
                          </td>

                          {/* Date */}
                          <td className="px-4 py-4 text-gray-500 text-xs">
                            {formatDate(property.created_at)}
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                href={`/properties/${property.id}`}
                                className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                                title="View listing"
                              >
                                <Eye className="w-4 h-4" />
                              </Link>
                              <Link
                                href={`/agent/listings/${property.id}/edit`}
                                className="p-2 rounded-lg text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                title="Edit listing"
                              >
                                <Edit3 className="w-4 h-4" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Back to Dashboard link */}
          <div className="mt-6">
            <Link href="/agent/dashboard" className="text-sm text-accent-500 hover:text-accent-600 transition-colors">
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
