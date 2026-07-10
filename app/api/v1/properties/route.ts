import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeShort, sanitizeText } from "@/lib/sanitize";

// GET /api/v1/properties - public listing with filters and pagination
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    // Filters
    const query = searchParams.get("query");
    const city = searchParams.get("city");
    const state = searchParams.get("state");
    const propertyType = searchParams.get("property_type");
    const listingType = searchParams.get("listing_type");
    const status = searchParams.get("status") || "available"; // default to available
    const minPrice = searchParams.get("min_price");
    const maxPrice = searchParams.get("max_price");
    const bedrooms = searchParams.get("bedrooms");
    const bathrooms = searchParams.get("bathrooms");
    const furnishing = searchParams.get("furnishing");
    const isFeatured = searchParams.get("is_featured");
    const agentId = searchParams.get("agent_id");

    // Pagination
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("page_size") || "10");
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    // Sorting
    const sortBy = searchParams.get("sort_by") || "newest";

    const supabase = await createClient();

    let queryBuilder = supabase
      .from("properties")
      .select(
        `
        id, organization_id, agent_id, title, description, property_type, listing_type, status, price,
        bedrooms, bathrooms, area_sqft, furnishing, amenities, parking_spaces, is_featured, view_count, created_at,
        location:locations(id, city, state, country, pincode, latitude, longitude),
        images:property_images(id, image_url, is_primary, display_order)
      `,
        { count: "exact" }
      );

    // Apply filters
    if (status) {
      // Admins and owners can see all statuses, guests/buyers can only see available properties
      queryBuilder = queryBuilder.eq("status", status);
    }
    if (propertyType) queryBuilder = queryBuilder.eq("property_type", propertyType);
    if (listingType) queryBuilder = queryBuilder.eq("listing_type", listingType);
    if (minPrice) queryBuilder = queryBuilder.gte("price", parseFloat(minPrice));
    if (maxPrice) queryBuilder = queryBuilder.lte("price", parseFloat(maxPrice));
    if (bedrooms) queryBuilder = queryBuilder.eq("bedrooms", parseInt(bedrooms));
    if (bathrooms) queryBuilder = queryBuilder.eq("bathrooms", parseInt(bathrooms));
    if (furnishing) queryBuilder = queryBuilder.eq("furnishing", furnishing);
    if (isFeatured) queryBuilder = queryBuilder.eq("is_featured", isFeatured === "true");
    if (agentId) queryBuilder = queryBuilder.eq("agent_id", agentId);

    // Apply location filtering (requires joins)
    if (city || state) {
      // In Supabase/PostgREST we filter on joined tables using postgrest dot notation
      // e.g. location.city.eq.Mumbai. But to filter out rows completely where relation doesn't match:
      // we filter on location!inner(...)
      let locationFilter = "";
      if (city && state) {
        locationFilter = `city.ilike.%${city}%,state.ilike.%${state}%`;
      } else if (city) {
        locationFilter = `city.ilike.%${city}%`;
      } else if (state) {
        locationFilter = `state.ilike.%${state}%`;
      }

      // Re-fetch query with inner join to enforce location filter
      queryBuilder = supabase
        .from("properties")
        .select(
          `
          id, organization_id, agent_id, title, description, property_type, listing_type, status, price,
          bedrooms, bathrooms, area_sqft, furnishing, amenities, parking_spaces, is_featured, view_count, created_at,
          location:locations!inner(id, city, state, country, pincode, latitude, longitude),
          images:property_images(id, image_url, is_primary, display_order)
        `,
          { count: "exact" }
        );

      if (status) queryBuilder = queryBuilder.eq("status", status);
      if (propertyType) queryBuilder = queryBuilder.eq("property_type", propertyType);
      if (listingType) queryBuilder = queryBuilder.eq("listing_type", listingType);
      if (minPrice) queryBuilder = queryBuilder.gte("price", parseFloat(minPrice));
      if (maxPrice) queryBuilder = queryBuilder.lte("price", parseFloat(maxPrice));
      if (bedrooms) queryBuilder = queryBuilder.eq("bedrooms", parseInt(bedrooms));
      if (bathrooms) queryBuilder = queryBuilder.eq("bathrooms", parseInt(bathrooms));
      if (furnishing) queryBuilder = queryBuilder.eq("furnishing", furnishing);
      if (isFeatured) queryBuilder = queryBuilder.eq("is_featured", isFeatured === "true");
      if (agentId) queryBuilder = queryBuilder.eq("agent_id", agentId);

      if (city) queryBuilder = queryBuilder.ilike("locations.city", `%${city}%`);
      if (state) queryBuilder = queryBuilder.ilike("locations.state", `%${state}%`);
    }

    // Apply text search on title/description
    if (query) {
      queryBuilder = queryBuilder.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
    }

    // Sorting
    if (sortBy === "price_asc") {
      queryBuilder = queryBuilder.order("price", { ascending: true });
    } else if (sortBy === "price_desc") {
      queryBuilder = queryBuilder.order("price", { ascending: false });
    } else if (sortBy === "oldest") {
      queryBuilder = queryBuilder.order("created_at", { ascending: true });
    } else if (sortBy === "area") {
      queryBuilder = queryBuilder.order("area_sqft", { ascending: false });
    } else {
      // Default to newest
      queryBuilder = queryBuilder.order("created_at", { ascending: false });
    }

    // Pagination bounds
    const { data, error, count } = await queryBuilder.range(from, to);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const totalPages = count ? Math.ceil(count / pageSize) : 0;

    return NextResponse.json({
      data,
      count,
      page,
      page_size: pageSize,
      total_pages: totalPages,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// POST /api/v1/properties - create property (authenticated agents or admins only)
export async function POST(request: Request) {
  try {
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
      .select("role, organization_id")
      .eq("id", authUser.id)
      .single();

    if (!profile || (profile.role !== "agent" && profile.role !== "admin")) {
      return NextResponse.json({ error: "Forbidden. Agent or Admin role required" }, { status: 403 });
    }

    const body = await request.json();
    const title = sanitizeShort(body.title);
    const description = sanitizeText(body.description, 5000);
    const property_type = body.property_type;
    const listing_type = body.listing_type;
    const price = body.price;
    const bedrooms = body.bedrooms;
    const bathrooms = body.bathrooms;
    const area_sqft = body.area_sqft;
    const furnishing = body.furnishing;
    const amenities = body.amenities;
    const year_built = body.year_built;
    const floor_number = body.floor_number;
    const total_floors = body.total_floors;
    const parking_spaces = body.parking_spaces;
    const city = sanitizeShort(body.city);
    const state = sanitizeShort(body.state);
    const country = sanitizeShort(body.country);
    const pincode = sanitizeShort(body.pincode, 20);
    const latitude = body.latitude;
    const longitude = body.longitude;

    if (!title || !property_type || !listing_type || !price || !city || !state) {
      return NextResponse.json(
        { error: "Missing required fields: title, property_type, listing_type, price, city, state" },
        { status: 400 }
      );
    }

    // 1. Get or create location record
    let locationId = null;

    // Check if location already exists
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
      // Create new location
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
        return NextResponse.json({ error: "Failed to create location: " + locationError.message }, { status: 500 });
      }
      locationId = newLocation.id;
    }

    // 2. Fetch agent profile id
    let agentProfileId = null;
    if (profile.role === "agent") {
      const { data: agentProfile } = await supabase
        .from("agent_profiles")
        .select("id")
        .eq("user_id", authUser.id)
        .single();

      if (agentProfile) {
        agentProfileId = agentProfile.id;
      }
    }

    // 3. Create property (initial status is 'pending' moderation for agent, or 'available' if created by admin)
    const initialStatus = profile.role === "admin" ? "available" : "pending";

    const { data: property, error: propertyError } = await supabase
      .from("properties")
      .insert({
        organization_id: profile.organization_id || null,
        agent_id: agentProfileId,
        title,
        description: description || null,
        property_type,
        listing_type,
        status: initialStatus,
        price,
        bedrooms: bedrooms || null,
        bathrooms: bathrooms || null,
        area_sqft: area_sqft || null,
        furnishing: furnishing || null,
        location_id: locationId,
        amenities: amenities || [],
        year_built: year_built || null,
        floor_number: floor_number || null,
        total_floors: total_floors || null,
        parking_spaces: parking_spaces || 0,
      })
      .select("*")
      .single();

    if (propertyError) {
      return NextResponse.json({ error: "Failed to create property: " + propertyError.message }, { status: 500 });
    }

    return NextResponse.json(property, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

