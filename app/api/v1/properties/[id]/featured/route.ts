import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// PATCH /api/v1/properties/[id]/featured - toggle is_featured flag (admin only)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", authUser.id)
      .single();

    if (!profile || profile.role !== "admin") {
      return NextResponse.json({ error: "Forbidden. Admin role required" }, { status: 403 });
    }

    const body = await request.json();
    const { is_featured } = body;

    if (typeof is_featured !== "boolean") {
      return NextResponse.json(
        { error: "is_featured must be a boolean" },
        { status: 400 }
      );
    }

    const { data: updatedProperty, error: updateError } = await supabase
      .from("properties")
      .update({ is_featured })
      .eq("id", id)
      .select("id, title, is_featured, status")
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    if (!updatedProperty) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    return NextResponse.json(updatedProperty);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
