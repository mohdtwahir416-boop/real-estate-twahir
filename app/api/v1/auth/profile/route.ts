import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();

    // Get current auth session user
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get profile from public.users
    const { data: profile, error: dbError } = await supabase
      .from("users")
      .select("id, organization_id, full_name, email, phone, role, avatar_url, is_verified, created_at")
      .eq("id", authUser.id)
      .single();

    if (dbError) {
      return NextResponse.json({ error: "Profile not found: " + dbError.message }, { status: 404 });
    }

    // If user is agent, fetch agent profile as well
    if (profile.role === "agent") {
      const { data: agentProfile, error: agentError } = await supabase
        .from("agent_profiles")
        .select("id, license_no, experience_years, bio, rating")
        .eq("user_id", authUser.id)
        .single();

      if (!agentError && agentProfile) {
        return NextResponse.json({
          ...profile,
          agent_profile: agentProfile,
        });
      }
    }

    return NextResponse.json(profile);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const supabase = await createClient();

    // Get current auth session user
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { full_name, phone, avatar_url, bio, license_no, experience_years } = body;

    // 1. Update basic profile in public.users
    const updateData: any = {};
    if (full_name !== undefined) updateData.full_name = full_name;
    if (phone !== undefined) updateData.phone = phone;
    if (avatar_url !== undefined) updateData.avatar_url = avatar_url;

    if (Object.keys(updateData).length > 0) {
      const { error: dbError } = await supabase
        .from("users")
        .update(updateData)
        .eq("id", authUser.id);

      if (dbError) {
        return NextResponse.json({ error: "Failed to update profile: " + dbError.message }, { status: 500 });
      }
    }

    // 2. Update agent profile if user is agent
    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", authUser.id)
      .single();

    if (profile?.role === "agent") {
      const agentUpdateData: any = {};
      if (bio !== undefined) agentUpdateData.bio = bio;
      if (license_no !== undefined) agentUpdateData.license_no = license_no;
      if (experience_years !== undefined) agentUpdateData.experience_years = experience_years;

      if (Object.keys(agentUpdateData).length > 0) {
        const { error: agentError } = await supabase
          .from("agent_profiles")
          .update(agentUpdateData)
          .eq("user_id", authUser.id);

        if (agentError) {
          return NextResponse.json({ error: "Failed to update agent details: " + agentError.message }, { status: 500 });
        }
      }
    }

    return NextResponse.json({ message: "Profile updated successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

