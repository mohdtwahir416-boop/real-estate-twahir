import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/v1/properties/nearby
 *
 * Returns properties within a lat/lng bounding box for the Map View.
 *
 * Query params:
 *   ne_lat, ne_lng   — North-East corner of the visible map viewport
 *   sw_lat, sw_lng   — South-West corner of the visible map viewport
 *   listing_type     — 'sale' | 'rent' (optional)
 *   property_type    — 'apartment' | 'villa' | 'plot' | 'commercial' (optional)
 *   limit            — max results (default 100, max 200)
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const neLat = parseFloat(searchParams.get("ne_lat") ?? "");
    const neLng = parseFloat(searchParams.get("ne_lng") ?? "");
    const swLat = parseFloat(searchParams.get("sw_lat") ?? "");
    const swLng = parseFloat(searchParams.get("sw_lng") ?? "");

    if (isNaN(neLat) || isNaN(neLng) || isNaN(swLat) || isNaN(swLng)) {
      return NextResponse.json(
        { error: "Required query params: ne_lat, ne_lng, sw_lat, sw_lng" },
        { status: 400 }
      );
    }

    const listingType = searchParams.get("listing_type");
    const propertyType = searchParams.get("property_type");
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "100"), 200);

    const supabase = await createClient();

    // Join properties ↔ locations filtered by bounding box
    let query = supabase
      .from("properties")
      .select(
        `
        id, title, price, property_type, listing_type, status, bedrooms, bathrooms, area_sqft, is_featured,
        location:locations!inner(id, city, state, latitude, longitude),
        images:property_images(image_url, is_primary)
      `
      )
      .eq("status", "available")
      .not("locations.latitude", "is", null)
      .not("locations.longitude", "is", null)
      .gte("locations.latitude", swLat)
      .lte("locations.latitude", neLat)
      .gte("locations.longitude", swLng)
      .lte("locations.longitude", neLng)
      .limit(limit);

    if (listingType) query = query.eq("listing_type", listingType);
    if (propertyType) query = query.eq("property_type", propertyType);

    const { data: properties, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data: properties, count: properties?.length ?? 0 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

