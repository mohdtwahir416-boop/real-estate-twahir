import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // 1. Verify user authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    // 2. Validate file size (max 5MB) and type (images only)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File size exceeds 5MB limit" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 });
    }

    // 3. Check if Cloudinary is configured
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    const isCloudinaryConfigured =
      cloudName &&
      cloudName !== "your-cloud-name" &&
      apiKey &&
      apiKey !== "your-cloudinary-api-key" &&
      apiSecret &&
      apiSecret !== "your-cloudinary-api-secret";

    if (isCloudinaryConfigured) {
      // Lazy load Cloudinary SDK only when configured
      const cloudinary = (await import("@/lib/cloudinary")).default;
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "twahir_properties";

      const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: "twahir",
            upload_preset: uploadPreset !== "twahir_properties" ? uploadPreset : undefined,
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        uploadStream.end(buffer);
      });

      const result = uploadResult as any;

      return NextResponse.json({
        url: result.secure_url,
        public_id: result.public_id,
        thumbnail_url: result.secure_url.replace("/upload/", "/upload/w_300,h_200,c_fill/"),
      });
    } else {
      // 4. Mock fallback for local testing without Cloudinary credentials
      console.warn("⚠️ Cloudinary is not configured in .env.local. Simulating mock image upload.");

      // Generate a nice random house image URL from Unsplash
      const mockImages = [
        "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
        "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
      ];
      const randomIndex = Math.floor(Math.random() * mockImages.length);
      const mockUrl = mockImages[randomIndex];
      const mockPublicId = `mock_cloudinary_id_${Date.now()}`;

      // Return simulated details
      return NextResponse.json({
        url: mockUrl,
        public_id: mockPublicId,
        thumbnail_url: mockUrl,
      });
    }
  } catch (error: any) {
    console.error("Storage upload error:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error during file upload" },
      { status: 500 }
    );
  }
}
export const dynamic = "force-dynamic";

