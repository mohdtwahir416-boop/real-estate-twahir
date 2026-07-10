import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeText } from "@/lib/sanitize";

// GET /api/v1/reviews?property_id=xxx - get reviews for a property
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get("property_id");

    if (!propertyId) {
      return NextResponse.json({ error: "property_id query param is required" }, { status: 400 });
    }

    const supabase = await createClient();

    const { data: reviews, error } = await supabase
      .from("reviews")
      .select(`
        id, rating, comment, created_at,
        user:users(id, full_name, avatar_url)
      `)
      .eq("property_id", propertyId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Compute average rating
    const avgRating =
      reviews && reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;

    return NextResponse.json({
      data: reviews,
      count: reviews?.length ?? 0,
      average_rating: parseFloat(avgRating.toFixed(1)),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}

// POST /api/v1/reviews - submit a review for a property
export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { property_id, rating, comment } = body;

    if (!property_id || !rating) {
      return NextResponse.json(
        { error: "property_id and rating are required" },
        { status: 400 }
      );
    }

    const ratingNum = parseInt(rating);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return NextResponse.json({ error: "Rating must be an integer between 1 and 5" }, { status: 400 });
    }

    // Check property exists
    const { data: property } = await supabase
      .from("properties")
      .select("id")
      .eq("id", property_id)
      .single();

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // Check for duplicate review
    const { data: existingReview } = await supabase
      .from("reviews")
      .select("id")
      .eq("property_id", property_id)
      .eq("user_id", authUser.id)
      .maybeSingle();

    if (existingReview) {
      return NextResponse.json(
        { error: "You have already submitted a review for this property" },
        { status: 409 }
      );
    }

    const { data: review, error: insertError } = await supabase
      .from("reviews")
      .insert({
        property_id,
        user_id: authUser.id,
        rating: ratingNum,
        comment: comment ? sanitizeText(comment, 1000) : null,
      })
      .select("*")
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 400 });
    }

    return NextResponse.json(review, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
