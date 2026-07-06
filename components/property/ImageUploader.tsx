"use client";

import { useState } from "react";
import { Upload, X, Check, Image as ImageIcon } from "lucide-react";

interface ImageUploaderProps {
  propertyId: string;
  onUploadSuccess?: () => void;
}

export default function ImageUploader({ propertyId, onUploadSuccess }: ImageUploaderProps) {
  const [imageUrl, setImageUrl] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleAddImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) return;

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch(`/api/v1/properties/${propertyId}/images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: [
            {
              image_url: imageUrl,
              is_primary: isPrimary,
              display_order: 0,
            },
          ],
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to add image");
      }

      setSuccess(true);
      setImageUrl("");
      setIsPrimary(false);
      if (onUploadSuccess) onUploadSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-6 bg-white border border-gray-200">
      <h3 className="text-lg font-heading font-600 text-gray-900 mb-2 flex items-center gap-2">
        <ImageIcon className="w-5 h-5 text-primary-500" /> Property Images
      </h3>
      <p className="text-sm text-gray-500 mb-4">
        Paste a image URL (e.g. from Unsplash or Cloudinary) to add it to this listing.
      </p>

      {error && (
        <div className="p-3 mb-3 text-xs text-error bg-red-50 rounded border border-red-100">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 mb-3 text-xs text-success bg-green-50 rounded border border-green-100 flex items-center gap-1">
          <Check className="w-4 h-4" /> Image added successfully!
        </div>
      )}

      <form onSubmit={handleAddImage} className="space-y-4">
        <div>
          <label htmlFor="image-url-input" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
            Image URL
          </label>
          <input
            id="image-url-input"
            type="url"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="input text-sm"
            placeholder="https://images.unsplash.com/photo-..."
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
          <input
            type="checkbox"
            checked={isPrimary}
            onChange={(e) => setIsPrimary(e.target.checked)}
            className="rounded border-gray-300 text-accent-600 focus:ring-accent-500"
          />
          Set as Primary (Hero) Image
        </label>

        <button
          type="submit"
          disabled={loading || !imageUrl}
          className="btn btn-secondary w-full flex items-center justify-center gap-2"
        >
          <Upload className="w-4 h-4" />
          {loading ? "Adding..." : "Add Image URL"}
        </button>
      </form>
    </div>
  );
}
