import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/v1/admin/analytics - platform-wide stats (admin only)
export async function GET() {
  try {
    const supabase = await createClient();

    // ── Auth + role check ────────────────────────────────────────────────────
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", authUser.id)
      .single();

    if (!profile || profile.role !== "admin") {
      return NextResponse.json({ error: "Forbidden. Admin role required" }, { status: 403 });
    }

    // ── Monthly window ───────────────────────────────────────────────────────
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const startOfMonthISO = startOfMonth.toISOString();

    // ── All-time totals (run in parallel) ────────────────────────────────────
    const [
      { count: totalUsers },
      { count: totalAgents },
      { count: totalProperties },
      { count: availableProperties },
      { count: pendingApprovals },
      { count: totalInquiries },
      { count: totalFavorites },
      // Monthly stats
      { count: newUsersThisMonth },
      { count: newPropertiesThisMonth },
      { count: propertyViewsThisMonth },
    ] = await Promise.all([
      supabase.from("users").select("*", { count: "exact", head: true }),
      supabase.from("users").select("*", { count: "exact", head: true }).eq("role", "agent"),
      supabase.from("properties").select("*", { count: "exact", head: true }),
      supabase.from("properties").select("*", { count: "exact", head: true }).eq("status", "available"),
      supabase.from("properties").select("*", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("inquiries").select("*", { count: "exact", head: true }),
      supabase.from("favorites").select("*", { count: "exact", head: true }),
      supabase.from("users").select("*", { count: "exact", head: true }).gte("created_at", startOfMonthISO),
      supabase.from("properties").select("*", { count: "exact", head: true }).gte("created_at", startOfMonthISO),
      supabase.from("property_views").select("*", { count: "exact", head: true }).gte("viewed_at", startOfMonthISO),
    ]);

    return NextResponse.json({
      total_users: totalUsers ?? 0,
      total_agents: totalAgents ?? 0,
      total_properties: totalProperties ?? 0,
      available_properties: availableProperties ?? 0,
      pending_approvals: pendingApprovals ?? 0,
      total_inquiries: totalInquiries ?? 0,
      total_favorites: totalFavorites ?? 0,
      // Monthly breakdowns (matches AdminAnalytics type)
      new_users_this_month: newUsersThisMonth ?? 0,
      new_properties_this_month: newPropertiesThisMonth ?? 0,
      property_views_this_month: propertyViewsThisMonth ?? 0,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

