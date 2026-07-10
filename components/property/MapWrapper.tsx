"use client";

import dynamic from "next/dynamic";

// Dynamically import InteractiveMap only on the client side to bypass server compilation of WebGL/Mapbox dependencies
const InteractiveMap = dynamic(
  () => import("./InteractiveMap"),
  { 
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#eef1f8] text-gray-700 min-h-[400px]">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-sm text-gray-500">Loading interactive map canvas...</p>
      </div>
    )
  }
);

interface MapWrapperProps {
  properties: any[];
}

export default function MapWrapper({ properties }: MapWrapperProps) {
  return <InteractiveMap properties={properties} />;
}
