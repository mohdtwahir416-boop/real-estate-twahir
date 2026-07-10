import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

// PATCH /api/v1/admin/users/[id] - manage users (verify or suspend/delete)
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { is_verified, role } = await request.json();

    const supabase = await createClient();

    // Check user auth and role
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

    // Prepare update parameters
    const updateData: any = {};
    if (is_verified !== undefined) updateData.is_verified = is_verified;
    if (role !== undefined) updateData.role = role;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No fields to update specified" }, { status: 400 });
    }

    // Perform write using admin client (bypasses users table policies)
    const adminSupabase = createAdminClient();
    const { data: updatedUser, error: updateError } = await adminSupabase
      .from("users")
      .update(updateData)
      .eq("id", id)
      .select("id, full_name, email, role, is_verified")
      .single();

    if (updateError) {
      return NextResponse.json({ error: "Failed to update user: " + updateError.message }, { status: 500 });
    }

    // Send a notification if verified
    if (is_verified === true) {
      await adminSupabase.from("notifications").insert({
        user_id: id,
        title: "Account Verified",
        message: "Your Quantum Real Estate account has been verified by the administrator.",
        type: "success",
      });
    }

    return NextResponse.json(updatedUser);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
