import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/v1/appointments - list appointments for the current user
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

    let query = supabase.from("appointments").select(`
      id, appointment_date, status, notes, created_at,
      property:properties(id, title, price, listing_type),
      buyer:users!appointments_buyer_id_fkey(id, full_name, email, phone),
      agent:agent_profiles(id, user:users(id, full_name, email, phone))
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
      // Buyers see their own appointments
      query = query.eq("buyer_id", authUser.id);
    }

    const { data: appointments, error } = await query.order("appointment_date", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(appointments);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// POST /api/v1/appointments - book an appointment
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
    const { property_id, appointment_date, notes } = body;

    if (!property_id || !appointment_date) {
      return NextResponse.json(
        { error: "property_id and appointment_date are required" },
        { status: 400 }
      );
    }

    // Validate appointment date is in the future
    const apptDate = new Date(appointment_date);
    if (isNaN(apptDate.getTime()) || apptDate <= new Date()) {
      return NextResponse.json(
        { error: "appointment_date must be a valid future date" },
        { status: 400 }
      );
    }

    // Fetch property and its agent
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
        { error: "This property is not currently available for appointments" },
        { status: 400 }
      );
    }

    if (!property.agent_id) {
      return NextResponse.json(
        { error: "This property does not have an assigned agent" },
        { status: 400 }
      );
    }

    const { data: appointment, error: insertError } = await supabase
      .from("appointments")
      .insert({
        property_id,
        buyer_id: authUser.id,
        agent_id: property.agent_id,
        appointment_date: apptDate.toISOString(),
        notes: notes || null,
        status: "pending",
      })
      .select("*")
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 400 });
    }

    // Notify agent of new appointment request
    const { data: agentProfile } = await supabase
      .from("agent_profiles")
      .select("user_id")
      .eq("id", property.agent_id)
      .single();

    if (agentProfile) {
      await supabase.from("notifications").insert({
        user_id: agentProfile.user_id,
        title: "New Appointment Request",
        message: `A buyer has requested an appointment for your property "${property.title}".`,
        type: "info",
        link: "/agent/dashboard",
      });
    }

    return NextResponse.json(appointment, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
