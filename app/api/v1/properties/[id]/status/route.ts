import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendPropertyApprovedEmail } from "@/lib/email";

// PATCH /api/v1/properties/[id]/status - update listing status (approve, sell, rent)
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { status } = await request.json();

    const allowedStatuses = ["available", "pending", "sold", "rented"];
    if (!status || !allowedStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Must be one of: " + allowedStatuses.join(", ") },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Check auth and role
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

    if (!profile || (profile.role !== "agent" && profile.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verify ownership and check status
    const { data: property, error: fetchError } = await supabase
      .from("properties")
      .select("agent_id, status, title")
      .eq("id", id)
      .single();

    if (fetchError || !property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // Role-based status transition validation
    if (profile.role === "agent") {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("id")
        .eq("user_id", authUser.id)
        .single();

      if (!agentProfile || property.agent_id !== agentProfile.id) {
        return NextResponse.json(
          { error: "Forbidden. You can only manage your own properties" },
          { status: 403 }
        );
      }

      // Agents cannot self-approve listings to "available" if currently "pending"
      if (property.status === "pending" && status === "available") {
        return NextResponse.json(
          { error: "Forbidden. Pending listings require Admin approval" },
          { status: 403 }
        );
      }
    }

    // Perform update
    const { data: updatedProperty, error: updateError } = await supabase
      .from("properties")
      .update({ status })
      .eq("id", id)
      .select("id, title, status")
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to update property status: " + updateError.message },
        { status: 500 }
      );
    }

    // ── Approval flow: notify agent via DB notification + email ──────────────
    if (profile.role === "admin" && status === "available" && property.status === "pending") {
      const { data: agentUser } = await supabase
        .from("agent_profiles")
        .select("user_id, user:users(full_name, email)")
        .eq("id", property.agent_id)
        .single();

      if (agentUser) {
        // In-DB notification
        await supabase.from("notifications").insert({
          user_id: agentUser.user_id,
          title: "Listing Approved",
          message: `Your property listing "${updatedProperty.title}" has been approved by the Admin and is now live.`,
          type: "approval",
          link: `/properties/${id}`,
        });

        // Email notification (fire-and-forget)
        const agentUserData = agentUser.user as any;
        if (agentUserData?.email) {
          sendPropertyApprovedEmail({
            agentEmail: agentUserData.email,
            agentName: agentUserData.full_name || "Agent",
            propertyTitle: updatedProperty.title,
            propertyId: id,
          }).catch(() => {
            // Already logged inside sendPropertyApprovedEmail
          });
        }
      }
    }

    return NextResponse.json(updatedProperty);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
