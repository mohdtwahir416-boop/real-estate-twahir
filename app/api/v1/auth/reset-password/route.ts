import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isStrongPassword } from "@/lib/sanitize";

// POST /api/v1/auth/reset-password
// Called after the user clicks the reset link in their email.
// Supabase embeds a recovery token in the URL; the client page exchanges
// it for a session before calling this endpoint.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const password: string = body.password ?? "";

    if (!password) {
      return NextResponse.json({ error: "New password is required" }, { status: 400 });
    }

    if (!isStrongPassword(password)) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Verify we have an active session (user must have clicked the reset link)
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid or expired reset session. Please request a new password reset link." },
        { status: 401 }
      );
    }

    // Update the user's password
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    return NextResponse.json({ message: "Password updated successfully. Please sign in with your new password." });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
