import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit, getRateLimitHeaders } from "@/lib/rate-limit";
import { isValidEmail } from "@/lib/sanitize";

// POST /api/v1/auth/forgot-password
// Triggers Supabase to send a password reset email.
export async function POST(request: Request) {
  // Rate limit: 3 requests per IP per 15 minutes
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "127.0.0.1";
  const rl = rateLimit(`forgot-pw:${ip}`, { limit: 3, windowMs: 15 * 60 * 1000 });
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: getRateLimitHeaders(rl, 3) }
    );
  }

  try {
    const body = await request.json();
    const email: string = (body.email ?? "").trim().toLowerCase();

    if (!email || !isValidEmail(email)) {
      return NextResponse.json({ error: "A valid email address is required" }, { status: 400 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const supabase = await createClient();

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${appUrl}/reset-password`,
    });

    if (error) {
      // Don't expose whether the email exists — always return success message
      console.error("Reset password email error:", error.message);
    }

    // Always return a success-like response to prevent email enumeration attacks
    return NextResponse.json(
      { message: "If that email address is in our database, you will receive a password recovery link shortly." },
      { headers: getRateLimitHeaders(rl, 3) }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
