import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeText } from "@/lib/sanitize";

// PATCH /api/v1/inquiries/[id] - agent replies to inquiry OR updates status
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

    if (!profile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }

    const body = await request.json();
    const { reply, status } = body;

    const allowedStatuses = ["new", "read", "replied"];
    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Must be one of: " + allowedStatuses.join(", ") },
        { status: 400 }
      );
    }

    // Fetch existing inquiry
    const { data: inquiry, error: fetchError } = await supabase
      .from("inquiries")
      .select("id, agent_id, user_id, status")
      .eq("id", id)
      .single();

    if (fetchError || !inquiry) {
      return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    }

    // Authorization: agents can only reply to their own inquiries; admins can do anything
    if (profile.role === "agent") {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("id")
        .eq("user_id", authUser.id)
        .single();

      if (!agentProfile || inquiry.agent_id !== agentProfile.id) {
        return NextResponse.json(
          { error: "Forbidden. You can only manage inquiries for your own properties" },
          { status: 403 }
        );
      }
    } else if (profile.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Build update payload
    const updateData: Record<string, unknown> = {};

    if (status) updateData.status = status;

    if (reply !== undefined) {
      updateData.reply = sanitizeText(reply, 2000);
      updateData.replied_at = new Date().toISOString();
      updateData.status = "replied"; // auto-set status on reply
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    }

    const { data: updatedInquiry, error: updateError } = await supabase
      .from("inquiries")
      .update(updateData)
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Notify the buyer that their inquiry received a reply
    if (reply !== undefined && inquiry.user_id) {
      await supabase.from("notifications").insert({
        user_id: inquiry.user_id,
        title: "Inquiry Update",
        message: "An agent has replied to your inquiry. Check your dashboard for details.",
        type: "info",
        link: "/dashboard",
      });
    }

    return NextResponse.json(updatedInquiry);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/v1/inquiries/[id] - admin deletes inquiry
export async function DELETE(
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

    const { error } = await supabase.from("inquiries").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ message: "Inquiry deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
