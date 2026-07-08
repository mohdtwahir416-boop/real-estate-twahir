import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { rateLimit, getRateLimitHeaders } from "@/lib/rate-limit";
import { isValidEmail, isStrongPassword, sanitizeShort } from "@/lib/sanitize";
import { sendWelcomeEmail } from "@/lib/email";

// POST /api/v1/auth/register
export async function POST(request: Request) {
  // ── Rate limiting: 5 registrations per IP per 15 minutes ──────────────────
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "127.0.0.1";
  const rl = rateLimit(`register:${ip}`, { limit: 5, windowMs: 15 * 60 * 1000 });
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: getRateLimitHeaders(rl, 5) }
    );
  }

  try {
    const body = await request.json();
    const email: string = (body.email ?? "").trim().toLowerCase();
    const password: string = body.password ?? "";
    const full_name: string = sanitizeShort(body.full_name);
    const role: string = body.role ?? "user";
    const phone: string = sanitizeShort(body.phone, 30);

    // ── Server-side validation ────────────────────────────────────────────────
    if (!email || !password || !full_name || !role) {
      return NextResponse.json(
        { error: "Missing required fields: email, password, full_name, role" },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Invalid email address format" },
        { status: 400 }
      );
    }

    if (!isStrongPassword(password)) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long" },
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

    // ── 1. Sign up via Supabase Auth ─────────────────────────────────────────
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name,
          phone: phone || undefined,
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

    // ── 2. Upsert into public.users via admin client (bypasses RLS) ───────────
    const adminSupabase = await createAdminClient();
    const { error: dbError } = await adminSupabase.from("users").upsert(
      {
        id: authUser.id,
        full_name,
        email,
        phone: phone || null,
        role,
        is_verified: false,
      },
      { onConflict: "id" }
    );

    if (dbError) {
      // Rollback auth user
      await adminSupabase.auth.admin.deleteUser(authUser.id);
      return NextResponse.json(
        { error: "Failed to save user profile: " + dbError.message },
        { status: 500 }
      );
    }

    // ── 3. Create agent_profile row if role is agent ──────────────────────────
    if (role === "agent") {
      const { error: agentError } = await adminSupabase.from("agent_profiles").upsert(
        { user_id: authUser.id, experience_years: 0, rating: 5.0 },
        { onConflict: "user_id" }
      );

      if (agentError) {
        // Rollback
        await adminSupabase.from("users").delete().eq("id", authUser.id);
        await adminSupabase.auth.admin.deleteUser(authUser.id);
        return NextResponse.json(
          { error: "Failed to create agent profile: " + agentError.message },
          { status: 500 }
        );
      }
    }

    // ── 4. Send welcome email (fire-and-forget) ───────────────────────────────
    sendWelcomeEmail({ to: email, full_name, role }).catch(() => {
      // already logged inside sendWelcomeEmail
    });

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
      { status: 201, headers: getRateLimitHeaders(rl, 5) }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
