import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/v1/agent/dashboard - agent stats (inquiries, properties, views)
export async function GET() {
  try {
    const supabase = await createClient();

    // ── Auth check ──────────────────────────────────────────────────────────
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("users")
      .select("role, full_name, email, avatar_url")
      .eq("id", authUser.id)
      .single();

    if (!profile || (profile.role !== "agent" && profile.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden. Agent or Admin role required" }, { status: 403 });
    }

    // ── Fetch agent profile ─────────────────────────────────────────────────
    const { data: agentProfile } = await supabase
      .from("agent_profiles")
      .select("id, license_no, experience_years, bio, rating")
      .eq("user_id", authUser.id)
      .single();

    if (!agentProfile) {
      return NextResponse.json({ error: "Agent profile not found" }, { status: 404 });
    }

    const agentProfileId = agentProfile.id;

    // ── Parallel DB queries ─────────────────────────────────────────────────

    const [
      { data: properties },
      { count: totalInquiries },
      { count: newInquiries },
    ] = await Promise.all([
      // All properties with their stats
      supabase
        .from("properties")
        .select("id, title, status, view_count, created_at, price, listing_type, property_type")
        .eq("agent_id", agentProfileId)
        .order("created_at", { ascending: false }),

      // Total inquiries for this agent
      supabase
        .from("inquiries")
        .select("*", { count: "exact", head: true })
        .eq("agent_id", agentProfileId),

      // New (unread) inquiries
      supabase
        .from("inquiries")
        .select("*", { count: "exact", head: true })
        .eq("agent_id", agentProfileId)
        .eq("status", "new"),
    ]);

    const propertiesList = properties ?? [];

    // Calculate property stats
    const totalProperties = propertiesList.length;
    const availableProperties = propertiesList.filter((p) => p.status === "available").length;
    const pendingProperties = propertiesList.filter((p) => p.status === "pending").length;
    const totalViews = propertiesList.reduce((sum, p) => sum + (p.view_count || 0), 0);

    // Get actual favorites count for this agent's properties
    const propertyIds = propertiesList.map((p) => p.id);
    let favoritesCount = 0;
    if (propertyIds.length > 0) {
      const { count } = await supabase
        .from("favorites")
        .select("*", { count: "exact", head: true })
        .in("property_id", propertyIds);
      favoritesCount = count ?? 0;
    }

    // Fetch recent inquiries (last 5)
    const { data: recentInquiries } = await supabase
      .from("inquiries")
      .select(`
        id, message, status, created_at,
        property:properties(id, title),
        user:users(id, full_name, email, phone)
      `)
      .eq("agent_id", agentProfileId)
      .order("created_at", { ascending: false })
      .limit(5);

    // Fetch unread notifications count
    const { count: unreadNotifications } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", authUser.id)
      .eq("is_read", false);

    return NextResponse.json({
      profile: {
        ...profile,
        agent_profile: agentProfile,
      },
      stats: {
        total_properties: totalProperties,
        available_properties: availableProperties,
        pending_properties: pendingProperties,
        total_views: totalViews,
        total_inquiries: totalInquiries ?? 0,
        new_inquiries: newInquiries ?? 0,
        total_favorites: favoritesCount,
        unread_notifications: unreadNotifications ?? 0,
      },
      recent_properties: propertiesList.slice(0, 5),
      recent_inquiries: recentInquiries ?? [],
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
