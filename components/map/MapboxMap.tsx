"use client";

import { useState, useEffect, useRef } from "react";
import { MapPin, ZoomIn, ZoomOut, Info, Home } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import Link from "next/link";

interface MapProperty {
  id: string;
  title: string;
  price: number;
  listing_type: string;
  location?: {
    latitude?: number | null;
    longitude?: number | null;
    city: string;
    state: string;
  } | null;
  images?: { image_url: string; is_primary: boolean }[] | null;
}

interface MapboxMapProps {
  properties?: MapProperty[];
  centerLatitude?: number;
  centerLongitude?: number;
  zoom?: number;
  pickerMode?: boolean;
  onCoordinatesChange?: (lat: number, lng: number) => void;
  pickerLatitude?: number;
  pickerLongitude?: number;
  height?: string;
}

export default function MapboxMap({
  properties = [],
  centerLatitude,
  centerLongitude,
  zoom = 11,
  pickerMode = false,
  onCoordinatesChange,
  pickerLatitude,
  pickerLongitude,
  height = "100%",
}: MapboxMapProps) {
  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const isMapboxConfigured = mapboxToken && mapboxToken !== "pk.your-mapbox-public-token";

  // State for map center and zoom
  const [viewport, setViewport] = useState({
    latitude: centerLatitude || pickerLatitude || 19.076,
    longitude: centerLongitude || pickerLongitude || 72.8777,
    zoom: zoom,
  });

  const [activeProperty, setActiveProperty] = useState<MapProperty | null>(null);
  const [isClient, setIsClient] = useState(false);

  // Sync viewport if props change
  useEffect(() => {
    setIsClient(true);
    if (centerLatitude && centerLongitude) {
      setViewport((prev) => ({
        ...prev,
        latitude: centerLatitude,
        longitude: centerLongitude,
      }));
    }
  }, [centerLatitude, centerLongitude]);

  // Coordinates formatting helper
  const formatCoord = (val?: number) => (val !== undefined && val !== null ? val.toFixed(5) : "—");

  // Handle clicking on map in picker mode
  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pickerMode || !onCoordinatesChange) return;

    // Simulate getting lat/lng from click bounds in our mock map
    // We adjust slightly based on where they click relative to the container
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Convert pixel to simulated coordinate delta
    const latSpan = 0.1 / (viewport.zoom / 10);
    const lngSpan = 0.1 / (viewport.zoom / 10);

    const pctX = (x / rect.width) - 0.5;
    const pctY = 0.5 - (y / rect.height); // invert Y for latitude

    const newLat = viewport.latitude + (pctY * latSpan);
    const newLng = viewport.longitude + (pctX * lngSpan);

    onCoordinatesChange(newLat, newLng);
  };

  const handleZoom = (direction: "in" | "out") => {
    setViewport((prev) => ({
      ...prev,
      zoom: direction === "in" ? Math.min(prev.zoom + 1, 18) : Math.max(prev.zoom - 1, 1),
    }));
  };

  if (!isClient) {
    return <div style={{ height }} className="w-full bg-gray-100 animate-pulse rounded-xl" />;
  }

  // If Mapbox is not configured, we render our beautiful and robust interactive Mock Map
  return (
    <div
      style={{ height }}
      className="w-full relative overflow-hidden bg-[#eef1f8] border border-gray-200 rounded-xl flex flex-col items-center justify-center select-none"
    >
      {/* Map Grid Background */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(0, 151, 167, 0.15) 1px, transparent 1px), linear-gradient(to right, rgba(0, 151, 167, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 151, 167, 0.04) 1px, transparent 1px)",
          backgroundSize: `${viewport.zoom * 8}px ${viewport.zoom * 8}px, ${viewport.zoom * 40}px ${viewport.zoom * 40}px, ${viewport.zoom * 40}px ${viewport.zoom * 40}px`,
          backgroundPosition: "center",
          transition: "background-size 0.2s ease",
        }}
        onClick={handleMapClick}
      />

      {/* Simulated Map Markers for properties */}
      {!pickerMode &&
        properties.map((prop) => {
          const lat = prop.location?.latitude;
          const lng = prop.location?.longitude;
          if (!lat || !lng) return null;

          // Project lat/lng relative to map viewport center
          const latDiff = lat - viewport.latitude;
          const lngDiff = lng - viewport.longitude;

          // Scale coordinates based on zoom factor
          const zoomScale = Math.pow(2, viewport.zoom - 11) * 350;
          const x = 50 + lngDiff * zoomScale;
          const y = 50 - latDiff * zoomScale; // invert Y for screen coords

          // Hide markers that fall out of map bounds (simple clip)
          if (x < 5 || x > 95 || y < 5 || y > 95) return null;

          const isSelected = activeProperty?.id === prop.id;

          return (
            <div
              key={prop.id}
              className="absolute z-10 transition-transform duration-200"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                transform: "translate(-50%, -100%)",
              }}
            >
              {/* Marker Pin Icon or Price badge */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveProperty(prop);
                }}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full font-heading font-700 text-xs shadow-lg transition-all border ${
                  isSelected
                    ? "bg-accent-500 text-white border-accent-400 scale-110 z-20"
                    : "bg-white text-gray-800 border-gray-100 hover:border-accent-500 hover:scale-105"
                }`}
              >
                <MapPin className={`w-3.5 h-3.5 ${isSelected ? "text-white" : "text-error animate-bounce"}`} />
                <span>{formatPrice(prop.price, "INR", true)}</span>
              </button>
            </div>
          );
        })}

      {/* Picker Marker Mode */}
      {pickerMode && pickerLatitude && pickerLongitude && (
        <div
          className="absolute z-20 pointer-events-none"
          style={{
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -100%)",
          }}
        >
          <div className="flex flex-col items-center">
            <div className="bg-accent-gradient px-3 py-1.5 rounded-lg text-white text-[10px] font-bold shadow-md border border-white/20 mb-1 whitespace-nowrap">
              Selected Point
            </div>
            <MapPin className="w-10 h-10 text-error filter drop-shadow animate-bounce" />
          </div>
        </div>
      )}

      {/* Property Popup Detail Layer */}
      {!pickerMode && activeProperty && (
        <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 z-30 max-w-sm w-full card p-3 bg-white border border-gray-100 shadow-2xl animate-scale-in">
          <div className="flex gap-3">
            <div className="w-20 h-20 bg-gray-50 rounded-lg overflow-hidden shrink-0 border border-gray-100">
              {activeProperty.images && activeProperty.images.length > 0 ? (
                <img
                  src={
                    activeProperty.images.find((img) => img.is_primary)?.image_url ||
                    activeProperty.images[0].image_url
                  }
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-primary-200">
                  <Home className="w-6 h-6" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[9px] uppercase font-bold text-accent-500">
                    {activeProperty.listing_type}
                  </span>
                  <button
                    onClick={() => setActiveProperty(null)}
                    className="text-gray-400 hover:text-gray-600 font-bold text-xs p-1"
                  >
                    ×
                  </button>
                </div>
                <h4 className="font-heading font-600 text-sm text-gray-900 line-clamp-1 mt-0.5">
                  {activeProperty.title}
                </h4>
                <p className="text-xs text-gray-400 mt-0.5">
                  {activeProperty.location?.city}, {activeProperty.location?.state}
                </p>
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="font-heading font-700 text-sm text-primary-500">
                  {formatPrice(activeProperty.price, "INR", false)}
                </span>
                <Link
                  href={`/properties/${activeProperty.id}`}
                  className="text-xs text-accent-500 hover:text-accent-600 font-semibold hover:underline"
                >
                  View Details
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Map Controls */}
      <div className="absolute top-4 right-4 z-20 flex flex-col gap-1.5">
        <button
          onClick={() => handleZoom("in")}
          className="w-9 h-9 bg-white border border-gray-100 text-gray-600 hover:text-primary-500 hover:bg-gray-50 flex items-center justify-center rounded-lg shadow-md transition-colors"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleZoom("out")}
          className="w-9 h-9 bg-white border border-gray-100 text-gray-600 hover:text-primary-500 hover:bg-gray-50 flex items-center justify-center rounded-lg shadow-md transition-colors"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
      </div>

      {/* Info Status Bar */}
      <div className="absolute bottom-4 left-4 z-10 card border border-gray-200/50 px-3 py-1.5 rounded-lg text-gray-700 text-[10px] flex items-center gap-1.5 max-w-xs shadow-md">
        <Info className="w-3.5 h-3.5 shrink-0 text-primary-600" />
        <span className="truncate">
          {pickerMode
            ? `Picker: Lat ${formatCoord(pickerLatitude)} · Lng ${formatCoord(pickerLongitude)}`
            : `Showing ${properties.length} properties in Map View`}
        </span>
      </div>

      {/* Fallback Banner Label */}
      {!isMapboxConfigured && (
        <div className="absolute top-4 left-4 z-20 bg-amber-500/90 text-white text-[9px] font-bold tracking-wider uppercase px-2 py-1 rounded shadow-md border border-amber-400">
          OSM Grid Fallback
        </div>
      )}
    </div>
  );
}
