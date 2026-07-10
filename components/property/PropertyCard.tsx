"use client";

import Link from "next/link";
import { MapPin, Building2, Heart } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";

import TiltContainer from "@/components/ui/TiltContainer";

interface PropertyCardProps {
  property: {
    id: string;
    title: string;
    price: number;
    property_type: string;
    listing_type: string;
    bedrooms: number | null;
    bathrooms: number | null;
    area_sqft: number | null;
    status: string;
    location?: {
      city: string;
      state: string;
    };
    images?: Array<{
      image_url: string;
      is_primary: boolean;
    }>;
  };
  isFavorite?: boolean;
  onFavoriteToggle?: (e: React.MouseEvent) => void;
}

export default function PropertyCard({ property, isFavorite = false, onFavoriteToggle }: PropertyCardProps) {
  const primaryImage =
    property.images?.find((img) => img.is_primary)?.image_url ||
    property.images?.[0]?.image_url;

  return (
    <TiltContainer className="w-full h-full">
      <div className="card card-interactive group relative w-full h-full">
      {/* Top Media Bar */}
      <div className="relative h-52 bg-gray-100 overflow-hidden">
        <Link href={`/properties/${property.id}`} className="block w-full h-full">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={property.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary-100 to-accent-100 flex items-center justify-center">
              <Building2 className="w-16 h-16 text-primary-300" />
            </div>
          )}
        </Link>

        {/* Floating Badges */}
        <div className="absolute top-3 left-3 flex gap-2">
          <span className={cn(
            "badge capitalize font-semibold shadow-sm",
            property.listing_type === "sale" ? "badge-accent" : "badge-success"
          )}>
            For {property.listing_type}
          </span>
          {property.status !== "available" && (
            <span className="badge badge-error capitalize font-semibold shadow-sm">
              {property.status}
            </span>
          )}
        </div>

        {/* Favorite Button */}
        {onFavoriteToggle && (
          <button
            onClick={onFavoriteToggle}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-gray-500 hover:text-red-500 shadow-sm hover:scale-110 active:scale-95 transition-all"
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            <Heart className={cn("w-4.5 h-4.5 transition-colors", isFavorite && "fill-red-500 text-red-500")} />
          </button>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent pointer-events-none" />
      </div>

      {/* Info Details */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="badge badge-muted text-[10px] uppercase font-bold tracking-wider">{property.property_type}</span>
          <span className="text-xs text-gray-400">ID: {property.id.slice(0, 8)}</span>
        </div>

        <Link href={`/properties/${property.id}`} className="block">
          <h3 className="font-heading font-600 text-gray-900 line-clamp-1 group-hover:text-primary-500 transition-colors">
            {property.title}
          </h3>
        </Link>

        <p className="flex items-center gap-1 text-sm text-gray-500 mt-1">
          <MapPin className="w-3.5 h-3.5 shrink-0 text-accent-500" />
          {property.location ? `${property.location.city}, ${property.location.state}` : "Location pending"}
        </p>

        {/* Specifications summary */}
        <div className="flex items-center gap-3 mt-3 text-xs text-gray-500 font-medium">
          {property.bedrooms != null && (
            <span>{property.bedrooms} BHK</span>
          )}
          {property.bathrooms != null && (
            <span>{property.bathrooms} Bath</span>
          )}
          {property.area_sqft != null && (
            <span>{property.area_sqft.toLocaleString()} sq.ft</span>
          )}
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <span className="text-lg font-heading font-700 text-primary-500">
            {formatPrice(property.price, "INR", true)}
          </span>
          <Link
            href={`/properties/${property.id}`}
            className="text-xs text-accent-500 font-semibold flex items-center gap-0.5 hover:underline"
          >
            Details
          </Link>
        </div>
      </div>
    </div>
  </TiltContainer>
  );
}
