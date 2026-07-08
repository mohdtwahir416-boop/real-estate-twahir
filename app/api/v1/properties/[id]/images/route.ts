import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST /api/v1/properties/[id]/images - link uploaded Cloudinary images to a property
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    // Check auth and ownership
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

    // Verify property ownership for agents
    const { data: property, error: fetchError } = await supabase
      .from("properties")
      .select("agent_id")
      .eq("id", id)
      .single();

    if (fetchError || !property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    if (profile.role === "agent") {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("id")
        .eq("user_id", authUser.id)
        .single();

      if (!agentProfile || property.agent_id !== agentProfile.id) {
        return NextResponse.json(
          { error: "Forbidden. You can only add images to your own properties" },
          { status: 403 }
        );
      }
    }

    const { images } = await request.json(); // Array of { image_url, cloudinary_id, is_primary, display_order }

    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: "Images array is required" }, { status: 400 });
    }

    // Prepare inserts
    const insertData = images.map((img) => ({
      property_id: id,
      image_url: img.image_url,
      cloudinary_id: img.cloudinary_id || null,
      is_primary: img.is_primary || false,
      display_order: img.display_order || 0,
    }));

    // If any new image is set to primary, reset existing primary images for this property
    const hasNewPrimary = insertData.some((img) => img.is_primary);
    if (hasNewPrimary) {
      await supabase
        .from("property_images")
        .update({ is_primary: false })
        .eq("property_id", id);
    }

    const { data: createdImages, error: insertError } = await supabase
      .from("property_images")
      .insert(insertData)
      .select("*");

    if (insertError) {
      return NextResponse.json({ error: "Failed to add images: " + insertError.message }, { status: 500 });
    }

    return NextResponse.json(createdImages, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/v1/properties/[id]/images?image_id=xxx - remove image from property
// Also deletes from Cloudinary if cloudinary_id is present (fixes orphaned storage leak)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const imageId = searchParams.get("image_id");

    if (!imageId) {
      return NextResponse.json({ error: "image_id is required as a query parameter" }, { status: 400 });
    }

    const supabase = await createClient();

    // Check auth and ownership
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

    // Verify property ownership for agents
    const { data: property, error: fetchError } = await supabase
      .from("properties")
      .select("agent_id")
      .eq("id", id)
      .single();

    if (fetchError || !property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    if (profile.role === "agent") {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("id")
        .eq("user_id", authUser.id)
        .single();

      if (!agentProfile || property.agent_id !== agentProfile.id) {
        return NextResponse.json(
          { error: "Forbidden. You can only delete images from your own properties" },
          { status: 403 }
        );
      }
    }

    // Fetch image record to get cloudinary_id before deleting
    const { data: imageRecord } = await supabase
      .from("property_images")
      .select("id, cloudinary_id")
      .eq("id", imageId)
      .eq("property_id", id)
      .single();

    if (!imageRecord) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    // ── Delete from Cloudinary if configured and cloudinary_id present ────────
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    const isCloudinaryConfigured =
      cloudName && cloudName !== "your-cloud-name" &&
      apiKey && apiKey !== "your-cloudinary-api-key" &&
      apiSecret && apiSecret !== "your-cloudinary-api-secret";

    if (isCloudinaryConfigured && imageRecord.cloudinary_id) {
      try {
        const cloudinary = (await import("@/lib/cloudinary")).default;
        await cloudinary.uploader.destroy(imageRecord.cloudinary_id);
      } catch (cloudinaryErr) {
        // Log but do not fail the request — DB deletion should still proceed
        console.error("Failed to delete image from Cloudinary:", cloudinaryErr);
      }
    }

    // Delete from DB
    const { error: deleteError } = await supabase
      .from("property_images")
      .delete()
      .eq("id", imageId)
      .eq("property_id", id);

    if (deleteError) {
      return NextResponse.json({ error: "Failed to delete image: " + deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ message: "Image deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
