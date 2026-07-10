import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/v1/buyer/dashboard - buyer stats and recent activity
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
      .select("id, full_name, email, phone, role, avatar_url, is_verified")
      .eq("id", authUser.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }

    // ── Parallel DB queries ─────────────────────────────────────────────────
    const [
      { count: totalFavorites },
      { count: totalInquiries },
      { count: unreadNotifications },
      { data: recentFavorites },
      { data: recentInquiries },
    ] = await Promise.all([
      // Total saved properties
      supabase
        .from("favorites")
        .select("*", { count: "exact", head: true })
        .eq("user_id", authUser.id),

      // Total inquiries sent
      supabase
        .from("inquiries")
        .select("*", { count: "exact", head: true })
        .eq("user_id", authUser.id),

      // Unread notifications
      supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", authUser.id)
        .eq("is_read", false),

      // Recent favorites (last 4)
      supabase
        .from("favorites")
        .select(`
          created_at,
          property:properties(
            id, title, price, property_type, listing_type, status, bedrooms, bathrooms,
            location:locations(city, state),
            images:property_images(image_url, is_primary)
          )
        `)
        .eq("user_id", authUser.id)
        .order("created_at", { ascending: false })
        .limit(4),

      // Recent inquiries (last 5)
      supabase
        .from("inquiries")
        .select(`
          id, message, status, reply, replied_at, created_at,
          property:properties(id, title, price, listing_type)
        `)
        .eq("user_id", authUser.id)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    return NextResponse.json({
      profile,
      stats: {
        total_favorites: totalFavorites ?? 0,
        total_inquiries: totalInquiries ?? 0,
        unread_notifications: unreadNotifications ?? 0,
      },
      recent_favorites: recentFavorites ?? [],
      recent_inquiries: recentInquiries ?? [],
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
