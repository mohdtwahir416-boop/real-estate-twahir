import { NextResponse } from "next/server";
import { geocode, reverseGeocode } from "@/lib/geocoding";

/**
 * GET /api/v1/geocoding
 *
 * Server-side geocoding proxy — hides the Mapbox token from the browser.
 *
 * Query params:
 *   q        — address to forward-geocode (e.g. "Mumbai, Maharashtra")
 *   lat, lng — coordinates to reverse-geocode (returns address)
 *
 * Exactly one of (q) or (lat + lng) must be provided.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const q = searchParams.get("q");
    const lat = searchParams.get("lat");
    const lng = searchParams.get("lng");

    // Forward geocoding
    if (q) {
      if (q.trim().length < 2) {
        return NextResponse.json({ error: "Query too short" }, { status: 400 });
      }

      const result = await geocode(q.trim());

      if (!result) {
        return NextResponse.json({ error: "Location not found" }, { status: 404 });
      }

      return NextResponse.json(result);
    }

    // Reverse geocoding
    if (lat && lng) {
      const latitude = parseFloat(lat);
      const longitude = parseFloat(lng);

      if (isNaN(latitude) || isNaN(longitude)) {
        return NextResponse.json({ error: "lat and lng must be valid numbers" }, { status: 400 });
      }

      const result = await reverseGeocode(latitude, longitude);

      if (!result) {
        return NextResponse.json({ error: "Unable to reverse geocode coordinates" }, { status: 404 });
      }

      return NextResponse.json(result);
    }

    return NextResponse.json(
      { error: "Provide either 'q' (forward geocoding) or 'lat' + 'lng' (reverse geocoding)" },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

