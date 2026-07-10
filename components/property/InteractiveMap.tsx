"use client";

import { useState, useMemo } from "react";
import Map, { Marker, NavigationControl, FullscreenControl } from "react-map-gl/mapbox";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapPin, X, Home, Compass } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import Link from "next/link";

interface Property {
  id: string;
  title: string;
  price: number;
  property_type: string;
  listing_type: string;
  status: string;
  location: {
    city: string;
    state: string;
    latitude: number | null;
    longitude: number | null;
  } | null;
  images: {
    image_url: string;
    is_primary: boolean;
  }[] | null;
}

interface InteractiveMapProps {
  properties: Property[];
}

export default function InteractiveMap({ properties }: InteractiveMapProps) {
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  
  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const isTokenConfigured = mapboxToken && mapboxToken !== "pk.your-mapbox-public-token";

  // Filter properties that have valid latitude and longitude coordinates
  const markers = useMemo(() => {
    return properties.filter(
      (p) =>
        p.location &&
        p.location.latitude !== null &&
        p.location.longitude !== null &&
        !isNaN(Number(p.location.latitude)) &&
        !isNaN(Number(p.location.longitude))
    );
  }, [properties]);

  // Set default map viewport focus with 3D tilted perspective
  const initialViewState = useMemo(() => {
    if (markers.length > 0) {
      // Find average latitude/longitude of markers
      const avgLat = markers.reduce((sum, m) => sum + Number(m.location!.latitude), 0) / markers.length;
      const avgLng = markers.reduce((sum, m) => sum + Number(m.location!.longitude), 0) / markers.length;
      return {
        latitude: avgLat,
        longitude: avgLng,
        zoom: markers.length === 1 ? 16 : 14.5, // Zoom closer for individual property, slightly wider for multiples
        pitch: 55, // tilted 3D map perspective angle
        bearing: -15, // bearing rotation
      };
    }
    // Default to Mumbai center
    return {
      latitude: 19.0760,
      longitude: 72.8777,
      zoom: 13,
      pitch: 55,
      bearing: -15,
    };
  }, [markers]);

  if (!isTokenConfigured) {
    return (
      <div className="w-full h-full relative flex flex-col items-center justify-center bg-[#eef1f8] overflow-hidden text-gray-800 p-6">
        {/* Dynamic Background Pattern */}
        <div className="absolute inset-0 bg-primary-500/5 opacity-40" style={{
          backgroundImage: "radial-gradient(circle, rgba(0, 151, 167, 0.15) 8%, transparent 9%)",
          backgroundSize: "24px 24px"
        }} />
        
        {/* Simulated Map Pins for preview */}
        {markers.slice(0, 5).map((m, idx) => {
          // Generate deterministic grid positions for visual simulation
          const topPercent = 25 + (idx * 15) % 55;
          const leftPercent = 20 + (idx * 18) % 65;
          return (
            <button
              key={m.id}
              onClick={() => setSelectedProperty(m)}
              className="absolute p-2 bg-white/95 text-slate-900 rounded-lg shadow-xl hover:scale-105 border border-primary-500/20 flex items-center gap-1.5 animate-float transition-all z-10"
              style={{
                top: `${topPercent}%`,
                left: `${leftPercent}%`,
                animationDelay: `${idx * 0.4}s`
              }}
            >
              <MapPin className="w-4 h-4 text-error fill-error/20" />
              <span className="text-xs font-bold font-mono">{formatPrice(m.price, "INR", true)}</span>
            </button>
          );
        })}

        <div className="relative z-20 max-w-md text-center flex flex-col items-center card bg-white p-8 rounded-2xl border border-gray-200/50 shadow-xl text-gray-800">
          <div className="w-16 h-16 rounded-full bg-primary-50 flex items-center justify-center mb-4 border border-primary-100">
            <Compass className="w-8 h-8 text-primary-600 animate-spin-slow" />
          </div>
          <h2 className="text-xl font-heading font-700 text-gray-900 mb-2">Mapbox Token Required</h2>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">
            The interactive map requires a Mapbox API token. Follow the steps below to initialize live maps:
          </p>
          <ol className="text-xs text-left text-gray-600 space-y-2 mb-6 max-w-xs font-sans">
            <li className="flex gap-2">
              <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center shrink-0 font-bold">1</span>
              <span>Create an account at <a href="https://mapbox.com" target="_blank" rel="noreferrer" className="underline text-primary-600 font-semibold">mapbox.com</a></span>
            </li>
            <li className="flex gap-2">
              <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center shrink-0 font-bold">2</span>
              <span>Copy your public token from your account dashboard.</span>
            </li>
            <li className="flex gap-2">
              <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center shrink-0 font-bold">3</span>
              <span>Paste it as <code className="bg-gray-100 text-gray-800 px-1 py-0.5 rounded text-[10px]">NEXT_PUBLIC_MAPBOX_TOKEN</code> inside your <code className="text-gray-800 font-mono">.env.local</code>.</span>
            </li>
          </ol>
          <p className="text-[11px] text-gray-400">
            Click on the floating price markers to inspect property details.
          </p>
        </div>

        {/* Floating Detail Overlay */}
        {selectedProperty && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-80 bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-100 p-4 z-30 animate-fade-in">
            <button 
              onClick={() => setSelectedProperty(null)}
              className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex gap-3">
              <div className="w-20 h-20 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                {selectedProperty.images?.[0] ? (
                  <img src={selectedProperty.images[0].image_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300"><Home className="w-6 h-6" /></div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[9px] uppercase font-bold text-accent-500 block mb-0.5">{selectedProperty.listing_type}</span>
                <h3 className="font-heading font-600 text-xs text-slate-950 truncate mb-0.5">{selectedProperty.title}</h3>
                <p className="text-[10px] text-slate-400 truncate mb-1">{selectedProperty.location?.city}, {selectedProperty.location?.state}</p>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-xs font-bold text-primary-500">{formatPrice(selectedProperty.price, "INR", true)}</span>
                  <Link href={`/properties/${selectedProperty.id}`} className="text-[10px] font-bold text-primary-500 hover:underline">
                    View Details →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const onMapLoad = (event: any) => {
    const map = event.target;
    const layers = map.getStyle().layers;
    const labelLayerId = layers.find(
      (layer: any) => layer.type === 'symbol' && layer.layout['text-field']
    )?.id;

    if (!map.getLayer('3d-buildings')) {
      map.addLayer(
        {
          'id': '3d-buildings',
          'source': 'composite',
          'source-layer': 'building',
          'filter': ['==', 'extrude', 'true'],
          'type': 'fill-extrusion',
          'minzoom': 14,
          'paint': {
            'fill-extrusion-color': '#0097a7', // Teal buildings match branding!
            'fill-extrusion-height': [
              'interpolate',
              ['linear'],
              ['zoom'],
              14,
              0,
              14.05,
              ['get', 'height']
            ],
            'fill-extrusion-base': [
              'interpolate',
              ['linear'],
              ['zoom'],
              14,
              0,
              14.05,
              ['get', 'min_height']
            ],
            'fill-extrusion-opacity': 0.35
          }
        },
        labelLayerId
      );
    }
  };

  return (
    <div className="w-full h-full relative">
      <Map
        initialViewState={initialViewState}
        mapStyle="mapbox://styles/mapbox/light-v11"
        mapboxAccessToken={mapboxToken}
        onLoad={onMapLoad}
        style={{ width: "100%", height: "100%" }}
      >
        <NavigationControl position="top-right" />
        <FullscreenControl position="top-right" />

        {markers.map((property) => {
          const lat = Number(property.location!.latitude);
          const lng = Number(property.location!.longitude);

          return (
            <Marker
              key={property.id}
              latitude={lat}
              longitude={lng}
              anchor="bottom"
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                setSelectedProperty(property);
              }}
            >
              <button className="flex flex-col items-center group focus:outline-none">
                <span className="opacity-0 group-hover:opacity-100 bg-white text-gray-800 border border-gray-200 text-[10px] font-bold py-1 px-2 rounded-md shadow-md mb-1 transition-opacity pointer-events-none whitespace-nowrap">
                  {formatPrice(property.price, "INR", true)}
                </span>
                <div className="w-8 h-8 rounded-full bg-white shadow-lg border border-primary-500/25 flex items-center justify-center text-primary-500 group-hover:bg-primary-500 group-hover:text-white transition-all transform group-hover:scale-110">
                  <Home className="w-4 h-4" />
                </div>
                <div className="w-1.5 h-1.5 bg-primary-500 rounded-full mt-0.5 border border-white shadow" />
              </button>
            </Marker>
          );
        })}
      </Map>

      {/* Floating Property Detail Overlay when Marker is clicked */}
      {selectedProperty && (
        <div className="absolute bottom-6 left-6 right-6 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-80 bg-white/95 backdrop-blur-sm text-slate-900 rounded-xl shadow-2xl border border-slate-100 p-4 z-30 animate-fade-in">
          <button 
            onClick={() => setSelectedProperty(null)}
            className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex gap-3">
            <div className="w-20 h-20 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
              {selectedProperty.images?.[0] ? (
                <img src={selectedProperty.images[0].image_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300"><Home className="w-6 h-6" /></div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[9px] uppercase font-bold text-accent-500 block mb-0.5">{selectedProperty.listing_type}</span>
              <h3 className="font-heading font-600 text-xs text-slate-950 truncate mb-0.5">{selectedProperty.title}</h3>
              <p className="text-[10px] text-slate-400 truncate mb-1">{selectedProperty.location?.city}, {selectedProperty.location?.state}</p>
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs font-bold text-primary-500">{formatPrice(selectedProperty.price, "INR", true)}</span>
                <Link href={`/properties/${selectedProperty.id}`} className="text-[10px] font-bold text-primary-500 hover:underline">
                  View Details →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
