"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface PropertyGalleryProps {
  images?: Array<{
    id: string;
    image_url: string;
    is_primary: boolean;
  }>;
}

export default function PropertyGallery({ images = [] }: PropertyGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="w-full h-80 rounded-2xl bg-gray-100 flex flex-col items-center justify-center text-gray-400 border border-gray-200">
        <ImageIcon className="w-12 h-12 mb-2 text-gray-300" />
        <p className="text-sm font-medium">No images uploaded for this listing</p>
      </div>
    );
  }

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-4">
      {/* Main Preview Container */}
      <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-gray-950 border border-gray-100 group shadow-sm">
        <img
          src={images[activeIndex]?.image_url}
          alt={`Property image ${activeIndex + 1}`}
          className="w-full h-full object-contain"
        />

        {images.length > 1 && (
          <>
            {/* Left navigation */}
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-gray-800 shadow hover:bg-white active:scale-95 transition-all opacity-0 group-hover:opacity-100"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Right navigation */}
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-gray-800 shadow hover:bg-white active:scale-95 transition-all opacity-0 group-hover:opacity-100"
              aria-label="Next image"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            {/* Counter Badge */}
            <div className="absolute bottom-4 right-4 px-3 py-1 rounded-pill bg-white/80 border border-gray-200/50 backdrop-blur-sm text-xs font-semibold text-gray-800 shadow-sm">
              {activeIndex + 1} / {images.length}
            </div>
          </>
        )}
      </div>

      {/* Thumbnails Row */}
      {images.length > 1 && (
        <div className="grid grid-cols-5 md:grid-cols-8 gap-2">
          {images.map((img, index) => (
            <button
              key={img.id || index}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={cn(
                "relative aspect-video rounded-lg overflow-hidden border-2 bg-gray-50 hover:opacity-90 active:scale-95 transition-all",
                activeIndex === index ? "border-accent-500 ring-2 ring-blue-100" : "border-transparent"
              )}
            >
              <img src={img.image_url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
