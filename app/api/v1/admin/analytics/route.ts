import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    // Check auth and role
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

    // 1. Get counts
    const { count: totalUsers } = await supabase.from("users").select("*", { count: "exact", head: true });
    
    // Total agents
    const { count: totalAgents } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("role", "agent");

    // Total properties
    const { count: totalProperties } = await supabase.from("properties").select("*", { count: "exact", head: true });

    // Available properties
    const { count: availableProperties } = await supabase
      .from("properties")
      .select("*", { count: "exact", head: true })
      .eq("status", "available");

    // Pending approvals
    const { count: pendingApprovals } = await supabase
      .from("properties")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending");

    // Total inquiries
    const { count: totalInquiries } = await supabase.from("inquiries").select("*", { count: "exact", head: true });

    // Total favorites
    const { count: totalFavorites } = await supabase.from("favorites").select("*", { count: "exact", head: true });

    return NextResponse.json({
      total_users: totalUsers || 0,
      total_agents: totalAgents || 0,
      total_properties: totalProperties || 0,
      available_properties: availableProperties || 0,
      pending_approvals: pendingApprovals || 0,
      total_inquiries: totalInquiries || 0,
      total_favorites: totalFavorites || 0,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
