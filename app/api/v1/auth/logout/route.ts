import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST /api/v1/auth/logout
// Returns JSON 200 so client-side callers (router.push) work correctly.
// A redirect response breaks fetch()-based logout callers.
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const acceptHeader = request.headers.get("accept") || "";
    if (acceptHeader.includes("application/json")) {
      return NextResponse.json(
        { message: "Logged out successfully", redirectTo: "/login" },
        { status: 200 }
      );
    }

    return NextResponse.redirect(
      new URL("/login", process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
      { status: 302 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

