import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/v1/properties/[id] - fetch property details
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const { data: property, error } = await supabase
      .from("properties")
      .select(`
        id, organization_id, agent_id, title, description, property_type, listing_type, status, price,
        bedrooms, bathrooms, area_sqft, furnishing, amenities, parking_spaces, is_featured, view_count, created_at,
        location:locations(id, city, state, country, pincode, latitude, longitude),
        images:property_images(id, image_url, is_primary, display_order),
        agent:agent_profiles(
          id, license_no, experience_years, bio, rating,
          user:users(id, full_name, email, phone, avatar_url)
        )
      `)
      .eq("id", id)
      .single();

    if (error || !property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // Increment views asynchronously
    // In next.js route handler we can trigger an insertion into property_views without awaiting it to keep response fast
    const ipAddress = request.headers.get("x-forwarded-for") || "127.0.0.1";
    
    // We can fetch current user if available to link the view
    const { data: authData } = await supabase.auth.getUser();
    
    // Non-blocking write to property_views
    supabase
      .from("property_views")
      .insert({
        property_id: id,
        user_id: authData?.user?.id || null,
        ip_address: ipAddress,
      })
      .then(({ error: viewError }) => {
        if (viewError) console.error("Failed to record view:", viewError.message);
      });

    return NextResponse.json(property);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// PUT /api/v1/properties/[id] - update property details
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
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

    if (!profile || (profile.role !== "agent" && profile.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch existing property to verify ownership
    const { data: existingProperty, error: fetchError } = await supabase
      .from("properties")
      .select("agent_id, location_id")
      .eq("id", id)
      .single();

    if (fetchError || !existingProperty) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // If agent, check if they own the property
    if (profile.role === "agent") {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("id")
        .eq("user_id", authUser.id)
        .single();

      if (!agentProfile || existingProperty.agent_id !== agentProfile.id) {
        return NextResponse.json({ error: "Forbidden. You can only modify your own properties" }, { status: 403 });
      }
    }

    const body = await request.json();
    const {
      title,
      description,
      property_type,
      listing_type,
      price,
      bedrooms,
      bathrooms,
      area_sqft,
      furnishing,
      amenities,
      year_built,
      floor_number,
      total_floors,
      parking_spaces,
      city,
      state,
      country,
      pincode,
      latitude,
      longitude,
    } = body;

    // 1. Handle location updates if location details are provided
    let locationId = existingProperty.location_id;
    if (city && state) {
      // Find or create location
      const { data: existingLocation } = await supabase
        .from("locations")
        .select("id")
        .eq("city", city)
        .eq("state", state)
        .eq("country", country || "India")
        .eq("pincode", pincode || "")
        .limit(1)
        .maybeSingle();

      if (existingLocation) {
        locationId = existingLocation.id;
      } else {
        const { data: newLocation, error: locationError } = await supabase
          .from("locations")
          .insert({
            city,
            state,
            country: country || "India",
            pincode: pincode || null,
            latitude: latitude || null,
            longitude: longitude || null,
          })
          .select("id")
          .single();

        if (locationError) {
          return NextResponse.json({ error: "Failed to update location: " + locationError.message }, { status: 500 });
        }
        locationId = newLocation.id;
      }
    }

    // 2. Perform property update
    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (property_type !== undefined) updateData.property_type = property_type;
    if (listing_type !== undefined) updateData.listing_type = listing_type;
    if (price !== undefined) updateData.price = price;
    if (bedrooms !== undefined) updateData.bedrooms = bedrooms;
    if (bathrooms !== undefined) updateData.bathrooms = bathrooms;
    if (area_sqft !== undefined) updateData.area_sqft = area_sqft;
    if (furnishing !== undefined) updateData.furnishing = furnishing;
    if (amenities !== undefined) updateData.amenities = amenities;
    if (year_built !== undefined) updateData.year_built = year_built;
    if (floor_number !== undefined) updateData.floor_number = floor_number;
    if (total_floors !== undefined) updateData.total_floors = total_floors;
    if (parking_spaces !== undefined) updateData.parking_spaces = parking_spaces;
    updateData.location_id = locationId;

    // Reset status to pending for moderation on update (only for agents)
    if (profile.role === "agent") {
      updateData.status = "pending";
    }

    const { data: updatedProperty, error: updateError } = await supabase
      .from("properties")
      .update(updateData)
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      return NextResponse.json({ error: "Failed to update property: " + updateError.message }, { status: 500 });
    }

    return NextResponse.json(updatedProperty);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/v1/properties/[id] - delete property
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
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

    if (!profile || (profile.role !== "agent" && profile.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verify ownership
    const { data: existingProperty, error: fetchError } = await supabase
      .from("properties")
      .select("agent_id")
      .eq("id", id)
      .single();

    if (fetchError || !existingProperty) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    if (profile.role === "agent") {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("id")
        .eq("user_id", authUser.id)
        .single();

      if (!agentProfile || existingProperty.agent_id !== agentProfile.id) {
        return NextResponse.json({ error: "Forbidden. You can only delete your own properties" }, { status: 403 });
      }
    }

    const { error: deleteError } = await supabase
      .from("properties")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: "Failed to delete property: " + deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ message: "Property deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
