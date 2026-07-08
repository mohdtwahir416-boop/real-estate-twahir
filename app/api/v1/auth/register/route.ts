import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { email, password, full_name, role, phone } = await request.json();

    if (!email || !password || !full_name || !role) {
      return NextResponse.json(
        { error: "Missing required fields: email, password, full_name, role" },
        { status: 400 }
      );
    }

    if (role !== "user" && role !== "agent") {
      return NextResponse.json(
        { error: "Invalid role. Role must be 'user' or 'agent'" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // 1. Sign up the user via Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name,
          phone,
          role,
        },
      },
    });

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    const authUser = authData.user;
    if (!authUser) {
      return NextResponse.json({ error: "Failed to create user in auth" }, { status: 500 });
    }

    // 2. Use admin client to upsert into public.users to bypass RLS initially (handles trigger conflict gracefully)
    const adminSupabase = await createAdminClient();
    const { error: dbError } = await adminSupabase.from("users").upsert({
      id: authUser.id,
      full_name,
      email,
      phone: phone || null,
      role,
      is_verified: false,
    }, { onConflict: "id" });

    if (dbError) {
      // Clean up the auth user if public table insertion fails
      await adminSupabase.auth.admin.deleteUser(authUser.id);
      return NextResponse.json({ error: "Failed to save user profile: " + dbError.message }, { status: 500 });
    }

    // 3. If role is agent, upsert the agent profile
    if (role === "agent") {
      const { error: agentError } = await adminSupabase.from("agent_profiles").upsert({
        user_id: authUser.id,
        experience_years: 0,
        rating: 5.0,
      }, { onConflict: "user_id" });

      if (agentError) {
        // Rollback
        await adminSupabase.from("users").delete().eq("id", authUser.id);
        await adminSupabase.auth.admin.deleteUser(authUser.id);
        return NextResponse.json({ error: "Failed to create agent profile: " + agentError.message }, { status: 500 });
      }
    }

    return NextResponse.json(
      {
        message: "Registration successful. Please verify your email.",
        user: {
          id: authUser.id,
          email: authUser.email,
          full_name,
          role,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
