"use client";

import { MapPin, RefreshCw } from "lucide-react";

interface LocationPickerProps {
  latitude: number | string;
  longitude: number | string;
  onChange: (lat: number, lng: number) => void;
}

export default function LocationPicker({ latitude, longitude, onChange }: LocationPickerProps) {
  const handleAutoDetect = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          onChange(position.coords.latitude, position.coords.longitude);
        },
        (err) => {
          console.warn("Geolocation access denied or failed", err.message);
        }
      );
    }
  };

  return (
    <div className="card p-5 bg-white border border-gray-200">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-heading font-600 text-gray-800 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-accent-500" /> Interactive Map Location
        </h4>
        <button
          type="button"
          onClick={handleAutoDetect}
          className="text-xs text-accent-500 hover:text-accent-600 flex items-center gap-1 font-medium transition-colors"
        >
          <RefreshCw className="w-3 h-3" /> Detect Location
        </button>
      </div>

      {/* Map Placeholder Graphic */}
      <div className="w-full h-36 rounded-lg bg-gray-50 border border-gray-100 flex flex-col items-center justify-center relative overflow-hidden mb-3">
        <div className="absolute inset-0 bg-blue-50/20 opacity-50" style={{
          backgroundImage: "radial-gradient(circle, #E5E7EB 10%, transparent 11%)",
          backgroundSize: "12px 12px"
        }} />
        <MapPin className="w-8 h-8 text-error shrink-0 animate-bounce" />
        <span className="text-xs text-gray-400 mt-2 font-medium">Mapbox Map Container</span>
        {latitude && longitude && (
          <span className="text-[10px] text-gray-400 font-mono mt-1">
            Lat: {Number(latitude).toFixed(4)} · Lng: {Number(longitude).toFixed(4)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="latitude-picker-input" className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">
            Latitude
          </label>
          <input
            id="latitude-picker-input"
            type="number"
            step="any"
            value={latitude}
            onChange={(e) => onChange(parseFloat(e.target.value) || 0, Number(longitude))}
            className="input text-xs h-9 min-h-[36px]"
            placeholder="19.0760"
          />
        </div>
        <div>
          <label htmlFor="longitude-picker-input" className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">
            Longitude
          </label>
          <input
            id="longitude-picker-input"
            type="number"
            step="any"
            value={longitude}
            onChange={(e) => onChange(Number(latitude), parseFloat(e.target.value) || 0)}
            className="input text-xs h-9 min-h-[36px]"
            placeholder="72.8777"
          />
        </div>
      </div>
    </div>
  );
}
