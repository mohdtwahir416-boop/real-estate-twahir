"use client";

import dynamic from "next/dynamic";

const Property3DModel = dynamic(
  () => import("./Property3DModel"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-80 bg-gray-50 flex items-center justify-center rounded-xl animate-pulse border border-gray-100">
        <p className="text-sm text-gray-400">Loading 3D viewport canvas...</p>
      </div>
    )
  }
);

interface Property3DWrapperProps {
  propertyType: string;
}

export default function Property3DWrapper({ propertyType }: Property3DWrapperProps) {
  return <Property3DModel propertyType={propertyType} />;
}
