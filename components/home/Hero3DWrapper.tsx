"use client";

import dynamic from "next/dynamic";

const Hero3DBackground = dynamic(
  () => import("./Hero3DBackground"),
  {
    ssr: false,
    loading: () => <div className="absolute inset-0 bg-hero-gradient" aria-hidden="true" />
  }
);

export default function Hero3DWrapper() {
  return <Hero3DBackground />;
}
