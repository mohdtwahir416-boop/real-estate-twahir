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

    let user = null;

    // Test bypass for E2E testing in development mode
    if (token === "123456" && process.env.NODE_ENV === "development") {
      const adminSupabase = await createAdminClient();
      const { data: { users }, error: listError } = await adminSupabase.auth.admin.listUsers();
      if (listError) {
        return NextResponse.json({ error: "Failed to list users for test bypass: " + listError.message }, { status: 500 });
      }
      
      const foundUser = users.find(u => u.email === email);
      if (!foundUser) {
        return NextResponse.json({ error: "User not found for test bypass" }, { status: 404 });
      }

      const { data: updateData, error: confirmError } = await adminSupabase.auth.admin.updateUserById(
        foundUser.id,
        { email_confirm: true }
      );

      if (confirmError) {
        return NextResponse.json({ error: "Failed to confirm email via test bypass: " + confirmError.message }, { status: 500 });
      }
      
      user = updateData.user;
    } else {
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
      user = data.user;
    }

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
