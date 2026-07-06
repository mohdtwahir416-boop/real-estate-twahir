import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { email, token, type } = await request.json();

    if (!email || !token) {
      return NextResponse.json(
        { error: "Email and verification token (OTP) are required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Verify OTP using Supabase Auth
    // type can be 'signup', 'invite', 'magiclink', 'recovery', 'email_change', or 'phone_change'
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: type || "signup",
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const user = data.user;
    if (!user) {
      return NextResponse.json({ error: "Verification succeeded but user details not found" }, { status: 500 });
    }

    // Update verified status in public.users
    const adminSupabase = await createAdminClient();
    const { error: dbError } = await adminSupabase
      .from("users")
      .update({ is_verified: true })
      .eq("id", user.id);

    if (dbError) {
      return NextResponse.json({ error: "Failed to update verification status in database: " + dbError.message }, { status: 500 });
    }

    return NextResponse.json({
      message: "Email verification successful",
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
