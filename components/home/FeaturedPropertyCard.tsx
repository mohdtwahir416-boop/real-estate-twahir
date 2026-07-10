"use client";

import Link from "next/link";
import { Search, MapPin, Building2 } from "lucide-react";
import TiltContainer from "@/components/ui/TiltContainer";

interface FeaturedPropertyCardProps {
  property: {
    id: string;
    title: string;
    price: number;
    property_type: string;
    listing_type: string;
    bedrooms: number | null;
    bathrooms: number | null;
    area_sqft: number | null;
    primary_image: string | null;
    status: string;
    city: string;
    state: string;
  };
}

export default function FeaturedPropertyCard({ property }: FeaturedPropertyCardProps) {
  const priceFormatted =
    property.price >= 10_000_000
      ? `₹${(property.price / 10_000_000).toFixed(2)} Cr`
      : property.price >= 100_000
      ? `₹${(property.price / 100_000).toFixed(1)} L`
      : `₹${property.price.toLocaleString("en-IN")}`;

  return (
    <TiltContainer className="w-full h-full">
      <Link
        href={`/properties/${property.id}`}
        className="card card-interactive group block w-full h-full"
        aria-label={`View ${property.title} - ${priceFormatted}`}
      >
        <div className="relative h-52 bg-gray-100 overflow-hidden">
          {property.primary_image ? (
            <img
              src={property.primary_image}
              alt={`${property.title} property image`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary-100 to-accent-100 flex items-center justify-center">
              <Building2 className="w-16 h-16 text-primary-300" aria-hidden="true" />
            </div>
          )}
          {/* Badges */}
          <div className="absolute top-3 left-3 flex gap-2">
            <span className={`badge ${property.listing_type === "sale" ? "badge-accent" : "badge-success"}`}>
              {property.listing_type === "sale" ? "For Sale" : "For Rent"}
            </span>
          </div>
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" aria-hidden="true" />
        </div>

        <div className="p-4">
          <h3 className="font-heading font-600 text-gray-900 line-clamp-1 group-hover:text-primary-500 transition-colors">
            {property.title}
          </h3>
          <p className="flex items-center gap-1 text-sm text-gray-500 mt-1">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            {property.city}, {property.state}
          </p>

          {/* Stats */}
          <div className="flex items-center gap-3 mt-3 text-sm text-gray-600 font-medium">
            {property.bedrooms != null && (
              <span className="flex items-center gap-1">
                <span>{property.bedrooms}</span> BHK
              </span>
            )}
            {property.bathrooms != null && (
              <span className="flex items-center gap-1">
                <span>{property.bathrooms}</span> Bath
              </span>
            )}
            {property.area_sqft != null && (
              <span className="flex items-center gap-1">
                <span>{property.area_sqft.toLocaleString()}</span> sq.ft
              </span>
            )}
          </div>

          {/* Price + Type */}
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
            <span className="text-xl font-heading font-700 text-primary-500">{priceFormatted}</span>
            <span className="badge badge-muted capitalize">{property.property_type}</span>
          </div>
        </div>
      </Link>
    </TiltContainer>
  );
}
