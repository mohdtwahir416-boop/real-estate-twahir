import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Next.js 16 uses `proxy.ts` instead of `middleware.ts`.
 * This file handles:
 *   1. Supabase session refresh on every request
 *   2. Auth-route guards (redirect to dashboard if already logged in)
 *   3. Protected-route guards (redirect to login if not authenticated)
 *   4. Role-based access control (RBAC) from the DB for admin/agent routes
 */
export default async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh session (keeps auth cookies alive)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // ── Auth routes: redirect to dashboard if already logged in ──────────────
  const authRoutes = ["/login", "/register", "/verify", "/forgot-password"];
  if (authRoutes.some((r) => pathname.startsWith(r)) && user) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // ── Protected routes: redirect to login if not authenticated ─────────────
  const protectedPrefixes = ["/dashboard", "/agent", "/admin", "/profile", "/favorites", "/inquiries"];
  if (protectedPrefixes.some((r) => pathname.startsWith(r)) && !user) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // ── Role-based access control (RBAC) ─────────────────────────────────────
  // Always read the authoritative role from the DB to catch admin role changes
  // that would otherwise be stuck in the stale JWT until re-login.
  if (user && (pathname.startsWith("/admin") || pathname.startsWith("/agent"))) {
    let role = user.user_metadata?.role || "user";

    try {
      const { data: dbProfile } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .single();

      if (dbProfile?.role) {
        role = dbProfile.role;
      }
    } catch {
      // Fall back to JWT metadata if DB lookup fails
    }

    const isAdminRoute = pathname.startsWith("/admin");
    const isAgentRoute = pathname.startsWith("/agent");

    if (isAdminRoute && role !== "admin") {
      const fallback = role === "agent" ? "/agent/dashboard" : "/dashboard";
      return NextResponse.redirect(new URL(fallback, request.url));
    }

    if (isAgentRoute && role !== "agent" && role !== "admin") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images|icons|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
