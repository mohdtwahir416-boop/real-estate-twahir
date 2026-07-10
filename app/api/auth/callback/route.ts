import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * GET /api/auth/callback
 *
 * Supabase redirects here after OAuth (e.g. Google) or magic-link flows.
 * We exchange the `code` for a session, then redirect the user to their
 * intended destination (via the `next` query param, default /dashboard).
 */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") ?? "/dashboard";

  if (code) {
    const cookieStore = await cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch {
              // Server Component — safe to ignore
            }
          },
        },
      }
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      // Role-based redirect after OAuth login
      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profile?.role === "admin") {
        return NextResponse.redirect(new URL("/admin/dashboard", requestUrl.origin));
      }
      if (profile?.role === "agent") {
        return NextResponse.redirect(new URL("/agent/dashboard", requestUrl.origin));
      }

      // Default: honour the `next` param (e.g. /dashboard or the originally requested page)
      const safeNext = next.startsWith("/") ? next : "/dashboard";
      return NextResponse.redirect(new URL(safeNext, requestUrl.origin));
    }
  }

  // Something went wrong — send to login with an error hint
  return NextResponse.redirect(
    new URL("/login?error=oauth_failed", requestUrl.origin)
  );
}

