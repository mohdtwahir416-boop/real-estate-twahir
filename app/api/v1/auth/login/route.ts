import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit, getRateLimitHeaders } from "@/lib/rate-limit";

// POST /api/v1/auth/login
export async function POST(request: Request) {
  // ── Rate limiting: 10 login attempts per IP per 15 minutes ────────────────
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "127.0.0.1";
  const rl = rateLimit(`login:${ip}`, { limit: 10, windowMs: 15 * 60 * 1000 });
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      { status: 429, headers: getRateLimitHeaders(rl, 10) }
    );
  }

  try {
    const body = await request.json();
    const email: string = (body.email ?? "").trim().toLowerCase();
    const password: string = body.password ?? "";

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
      // Return the real Supabase error message — do not hide it.
      // Common values: "Invalid login credentials", "Email not confirmed"
      return NextResponse.json(
        { error: error.message },
        { status: 400, headers: getRateLimitHeaders(rl, 10) }
      );
    }

    // Fetch role and profile from public.users
    const { data: dbUser, error: dbError } = await supabase
      .from("users")
      .select("role, is_verified, full_name, avatar_url")
      .eq("id", data.user.id)
      .single();

    if (dbError || !dbUser) {
      // Auth succeeded but profile row missing — rare edge case
      return NextResponse.json(
        { error: "User profile not found. Please contact support." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "Login successful",
        user: {
          id: data.user.id,
          email: data.user.email,
          full_name: dbUser.full_name,
          role: dbUser.role,
          is_verified: dbUser.is_verified,
          avatar_url: dbUser.avatar_url,
        },
        session: {
          access_token: data.session?.access_token,
          expires_at: data.session?.expires_at,
        },
      },
      { headers: getRateLimitHeaders(rl, 10) }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

