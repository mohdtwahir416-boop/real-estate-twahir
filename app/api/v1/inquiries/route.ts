import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeText } from "@/lib/sanitize";
import { sendInquiryNotificationEmail } from "@/lib/email";

// GET /api/v1/inquiries - list inquiries for current user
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
        id, user_id, property_id, agent_id, message, status, reply, replied_at, created_at,
        property:properties(id, title, price, listing_type),
        user:users(id, full_name, email, phone)
      `);

    if (profile.role === "agent") {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("id")
        .eq("user_id", authUser.id)
        .single();

      if (agentProfile) {
        query = query.eq("agent_id", agentProfile.id);
      }
    } else if (profile.role !== "admin") {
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

    const body = await request.json();
    const property_id: string = body.property_id ?? "";
    const message: string = sanitizeText(body.message, 2000);

    if (!property_id || !message.trim()) {
      return NextResponse.json(
        { error: "property_id and message are required" },
        { status: 400 }
      );
    }

    // Find the property and its agent
    const { data: property, error: propError } = await supabase
      .from("properties")
      .select("agent_id, title, status")
      .eq("id", property_id)
      .single();

    if (propError || !property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    if (property.status !== "available") {
      return NextResponse.json(
        { error: "This property is not currently available for inquiries" },
        { status: 400 }
      );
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

    // ── Notify agent via in-DB notification + email ──────────────────────────
    if (property.agent_id) {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("user_id, user:users(full_name, email)")
        .eq("id", property.agent_id)
        .single();

      if (agentProfile) {
        // In-DB notification
        await supabase.from("notifications").insert({
          user_id: agentProfile.user_id,
          title: "New Property Inquiry",
          message: `A buyer has sent an inquiry regarding your property "${property.title}".`,
          type: "inquiry",
          link: `/agent/dashboard`,
        });

        // Email notification (fire-and-forget)
        const { data: buyerProfile } = await supabase
          .from("users")
          .select("full_name, email")
          .eq("id", authUser.id)
          .single();

        const agentUser = agentProfile.user as any;
        if (agentUser?.email && buyerProfile) {
          sendInquiryNotificationEmail({
            agentEmail: agentUser.email,
            agentName: agentUser.full_name || "Agent",
            buyerName: buyerProfile.full_name,
            buyerEmail: buyerProfile.email,
            propertyTitle: property.title,
            propertyId: property_id,
            message,
          }).catch(() => {
            // Already logged inside sendInquiryNotificationEmail
          });
        }
      }
    }

    return NextResponse.json(inquiry, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

