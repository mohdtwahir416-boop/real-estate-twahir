import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Get the user's role and verification status from the public users table
    const { data: dbUser, error: dbError } = await supabase
      .from("users")
      .select("role, is_verified, full_name")
      .eq("id", data.user.id)
      .single();

    if (dbError) {
      return NextResponse.json({ error: "User profile not found in database" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Login successful",
      user: {
        id: data.user.id,
        email: data.user.email,
        full_name: dbUser.full_name,
        role: dbUser.role,
        is_verified: dbUser.is_verified,
      },
      session: data.session,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
