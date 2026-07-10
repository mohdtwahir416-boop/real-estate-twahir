import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query");

    if (!query || query.trim().length < 2) {
      return NextResponse.json([]);
    }

    const supabase = await createClient();

    // Query cities/states matching input query
    const { data: locations, error } = await supabase
      .from("locations")
      .select("city, state")
      .or(`city.ilike.%${query}%,state.ilike.%${query}%`)
      .order("city", { ascending: true })
      .limit(10);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // De-duplicate results
    const uniqueLocations = Array.from(
      new Map(locations.map((loc) => [`${loc.city}, ${loc.state}`, loc])).values()
    );

    return NextResponse.json(uniqueLocations);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

