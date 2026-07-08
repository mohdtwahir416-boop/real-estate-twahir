"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X, Check, Image as ImageIcon, Loader2 } from "lucide-react";

interface ImageUploaderProps {
  propertyId: string;
  onUploadSuccess?: () => void;
}

export default function ImageUploader({ propertyId, onUploadSuccess }: ImageUploaderProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      setLoading(true);
      setError(null);
      setSuccess(false);

      try {
        const newUploads = [];

        // Upload files sequentially to the upload API
        for (let i = 0; i < acceptedFiles.length; i++) {
          const file = acceptedFiles[i];
          const formData = new FormData();
          formData.append("file", file);

          const response = await fetch("/api/v1/storage/upload", {
            method: "POST",
            body: formData,
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.error || `Failed to upload image: ${file.name}`);
          }

          newUploads.push({
            image_url: data.url,
            cloudinary_id: data.public_id,
            is_primary: i === 0, // Make the first uploaded image in the batch the primary one
            display_order: i,
          });
        }

        // Link uploaded images to the property in the database
        const linkResponse = await fetch(`/api/v1/properties/${propertyId}/images`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ images: newUploads }),
        });

        const linkData = await linkResponse.json();

        if (!linkResponse.ok) {
          throw new Error(linkData.error || "Failed to link images to property database table");
        }

        setSuccess(true);
        if (onUploadSuccess) {
          onUploadSuccess();
        }
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred during upload.");
      } finally {
        setLoading(false);
      }
    },
    [propertyId, onUploadSuccess]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpeg", ".png", ".jpg", ".webp"],
    },
    maxSize: 5 * 1024 * 1024, // 5MB limit
    disabled: loading,
  });

  return (
    <div className="card p-6 bg-white border border-gray-200 shadow-sm">
      <h3 className="text-lg font-heading font-600 text-gray-900 mb-1 flex items-center gap-2">
        <ImageIcon className="w-5 h-5 text-primary-500" /> Property Images
      </h3>
      <p className="text-sm text-gray-500 mb-4">
        Drag & drop photos of your property here, or click to browse files.
      </p>

      {error && (
        <div className="p-3 mb-3 text-xs text-error bg-red-50 rounded border border-red-100 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-3 mb-3 text-xs text-success bg-green-50 rounded border border-green-100 flex items-center gap-1.5">
          <Check className="w-4 h-4" /> Images uploaded and saved successfully!
        </div>
      )}

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-3 ${
          isDragActive
            ? "border-accent-500 bg-blue-50/20"
            : "border-gray-200 hover:border-gray-300 bg-gray-50/50"
        } ${loading ? "opacity-60 cursor-not-allowed" : ""}`}
      >
        <input {...getInputProps()} />
        {loading ? (
          <>
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
            <p className="text-sm text-gray-600 font-medium">Uploading and processing files...</p>
          </>
        ) : (
          <>
            <Upload className="w-8 h-8 text-gray-400" />
            {isDragActive ? (
              <p className="text-sm text-primary-500 font-medium">Drop the files here...</p>
            ) : (
              <p className="text-sm text-gray-600">
                Drag & drop files here, or <span className="text-primary-500 font-medium hover:underline">browse</span>
              </p>
            )}
            <p className="text-xs text-gray-400">Supports PNG, JPG, JPEG, WEBP (Max 5MB)</p>
          </>
        )}
      </div>
    </div>
  );
}
