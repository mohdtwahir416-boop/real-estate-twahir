import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/v1/inquiries - list inquiries for current user (buyers see own, agents see for their properties)
export async function GET() {
  try {
    const supabase = await createClient();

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

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    let query = supabase
      .from("inquiries")
      .select(`
        id, user_id, property_id, message, status, reply, replied_at, created_at,
        property:properties(id, title, price, listing_type),
        user:users(id, full_name, email, phone)
      `);

    if (profile.role === "agent") {
      // Find the agent's profile ID
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("id")
        .eq("user_id", authUser.id)
        .single();

      if (agentProfile) {
        query = query.eq("agent_id", agentProfile.id);
      }
    } else if (profile.role !== "admin") {
      // Regular users only see their own inquiries
      query = query.eq("user_id", authUser.id);
    }

    const { data: inquiries, error } = await query.order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(inquiries);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// POST /api/v1/inquiries - submit inquiry
export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { property_id, message } = await request.json();

    if (!property_id || !message) {
      return NextResponse.json({ error: "property_id and message are required" }, { status: 400 });
    }

    // Find the property's agent
    const { data: property, error: propError } = await supabase
      .from("properties")
      .select("agent_id, title")
      .eq("id", property_id)
      .single();

    if (propError || !property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const { data: inquiry, error } = await supabase
      .from("inquiries")
      .insert({
        user_id: authUser.id,
        property_id,
        agent_id: property.agent_id || null,
        message,
        status: "new",
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Send notification to the agent if present
    if (property.agent_id) {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("user_id")
        .eq("id", property.agent_id)
        .single();

      if (agentProfile) {
        await supabase.from("notifications").insert({
          user_id: agentProfile.user_id,
          title: "New Property Inquiry",
          message: `A buyer has sent an inquiry regarding your property "${property.title}".`,
          type: "inquiry",
          link: `/agent/dashboard`, // link to agent dashboard
        });
      }
    }

    return NextResponse.json(inquiry, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
