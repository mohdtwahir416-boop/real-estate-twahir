import Link from "next/link";
import { redirect } from "next/navigation";
import { Users, Home, Clock, CheckCircle, AlertTriangle, ShieldCheck, Mail, UserCheck, Tag, PenTool } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";

export const metadata = {
  title: "Admin Control Center — Quantum Real Estate",
};

export default async function AdminDashboardPage() {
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

  if (!profile || profile.role !== "admin") {
    redirect("/");
  }

  // Fetch pending properties moderation queue
  const { data: pendingProperties } = await supabase
    .from("properties")
    .select(`
      id, title, price, property_type, listing_type, status, created_at,
      location:locations(city, state)
    `)
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  // Fetch all users to display management list
  const { data: users } = await supabase
    .from("users")
    .select("id, full_name, email, role, is_verified, created_at")
    .order("created_at", { ascending: false })
    .limit(10);

  // Fetch metrics counts
  const { count: userCount } = await supabase.from("users").select("*", { count: "exact", head: true });
  const { count: propertyCount } = await supabase.from("properties").select("*", { count: "exact", head: true });
  const { count: pendingCount } = await supabase.from("properties").select("*", { count: "exact", head: true }).eq("status", "pending");
  const { count: availableCount } = await supabase.from("properties").select("*", { count: "exact", head: true }).eq("status", "available");

  return (
    <>
      <Navbar user={{ id: authUser.id, full_name: profile.full_name, email: profile.email, role: "admin", avatar_url: profile.avatar_url || undefined }} />

      <main className="min-h-screen bg-background pt-[var(--header-height)] pb-12">
        <div className="container py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-heading font-700 text-gray-900">Admin Control Center</h1>
              <p className="text-gray-500 text-sm mt-1">Monitor users, verify agent profiles, and approve pending properties.</p>
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8" role="list">
            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-primary-500">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{userCount || 0}</span>
                <span className="text-xs text-gray-400">Total Users</span>
              </div>
            </div>

            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-success">
                <Home className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{propertyCount || 0}</span>
                <span className="text-xs text-gray-400">Total Properties</span>
              </div>
            </div>

            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-warning">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{pendingCount || 0}</span>
                <span className="text-xs text-gray-400">Pending Approval</span>
              </div>
            </div>

            <div className="card p-5 bg-white flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center text-green-600">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-2xl font-heading font-700 text-gray-900">{availableCount || 0}</span>
                <span className="text-xs text-gray-400">Live Properties</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Moderation Queue List (Left Side) */}
            <div className="lg:col-span-2 space-y-6">
              <div className="card bg-white overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="text-lg font-heading font-600 text-gray-900 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-warning" /> Moderation Queue ({pendingCount || 0})
                  </h2>
                </div>

                {!pendingProperties || pendingProperties.length === 0 ? (
                  <div className="p-12 text-center text-gray-500">
                    <CheckCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p className="text-sm font-semibold mb-1">Queue is empty</p>
                    <p className="text-xs text-gray-400">All properties have been moderated.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse" aria-label="Properties moderation queue">
                      <thead>
                        <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                          <th className="py-3 px-6">Property Title</th>
                          <th className="py-3 px-6">Location</th>
                          <th className="py-3 px-6">Price</th>
                          <th className="py-3 px-6 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-sm">
                        {pendingProperties.map((prop) => {
                          const loc = prop.location as any;
                          return (
                            <tr key={prop.id} className="hover:bg-gray-50/50">
                              <td className="py-3.5 px-6 font-semibold text-gray-900">{prop.title}</td>
                              <td className="py-3.5 px-6 text-xs text-gray-500">{loc?.city}, {loc?.state}</td>
                              <td className="py-3.5 px-6 font-medium text-primary-500">{formatPrice(prop.price, "INR", true)}</td>
                              <td className="py-3.5 px-6 text-right">
                                <div className="flex justify-end gap-2">
                                  <button
                                    onClick={async () => {
                                      const confirmApprove = confirm(`Approve property "${prop.title}"?`);
                                      if (confirmApprove) {
                                        const res = await fetch(`/api/v1/properties/${prop.id}/status`, {
                                          method: "PATCH",
                                          headers: { "Content-Type": "application/json" },
                                          body: JSON.stringify({ status: "available" }),
                                        });
                                        if (res.ok) {
                                          window.location.reload();
                                        } else {
                                          alert("Failed to approve property");
                                        }
                                      }
                                    }}
                                    className="btn btn-sm btn-primary bg-success hover:bg-success-dark font-medium shadow-none px-3 min-h-[32px]"
                                  >
                                    Approve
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

            {/* Users Control Board (Right Side) */}
            <div className="space-y-6">
              <div className="card bg-white p-6">
                <h2 className="text-lg font-heading font-600 text-gray-900 mb-6 flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary-500" /> User Directory
                </h2>

                <div className="space-y-4" role="list">
                  {users?.map((user) => (
                    <div key={user.id} className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-sm text-gray-900 block">{user.full_name}</span>
                          <span className="text-[10px] text-gray-400 block">{user.email}</span>
                        </div>
                        <span className={`badge capitalize text-[10px] font-bold ${
                          user.role === "admin"
                            ? "badge-error"
                            : user.role === "agent"
                            ? "badge-accent"
                            : "badge-primary"
                        }`}>
                          {user.role}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-100/50">
                        <span className="text-[10px] text-gray-400">
                          {user.is_verified ? (
                            <span className="text-success font-semibold flex items-center gap-0.5">
                              <ShieldCheck className="w-3.5 h-3.5" /> Verified
                            </span>
                          ) : (
                            <span className="text-warning font-semibold flex items-center gap-0.5">
                              <AlertTriangle className="w-3.5 h-3.5" /> Unverified
                            </span>
                          )}
                        </span>

                        {!user.is_verified && (
                          <button
                            onClick={async () => {
                              const confirmVerify = confirm(`Verify user "${user.full_name}"?`);
                              if (confirmVerify) {
                                const res = await fetch(`/api/v1/admin/users/${user.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ is_verified: true }),
                                });
                                if (res.ok) {
                                  window.location.reload();
                                } else {
                                  alert("Failed to verify user");
                                }
                              }
                            }}
                            className="text-[10px] font-bold text-accent-500 hover:text-accent-600 flex items-center gap-0.5"
                          >
                            <UserCheck className="w-3.5 h-3.5" /> Verify User
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
