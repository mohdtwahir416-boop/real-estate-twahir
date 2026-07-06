import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Twahir — Find Your Perfect Property",
    template: "%s | Twahir Real Estate",
  },
  description:
    "Discover residential and commercial properties for sale and rent. Advanced search, interactive maps, and verified listings — all in one place.",
  keywords: [
    "real estate",
    "properties for sale",
    "properties for rent",
    "apartments",
    "villas",
    "commercial property",
    "Twahir",
  ],
  authors: [{ name: "Twahir" }],
  creator: "Twahir",
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "Twahir — Find Your Perfect Property",
    description:
      "Discover residential and commercial properties for sale and rent.",
    siteName: "Twahir Real Estate",
  },
  twitter: {
    card: "summary_large_image",
    title: "Twahir — Find Your Perfect Property",
    description:
      "Discover residential and commercial properties for sale and rent.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Poppins:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://api.mapbox.com/mapbox-gl-js/v3.3.0/mapbox-gl.css"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
