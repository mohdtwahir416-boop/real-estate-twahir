import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/lib/theme-context";

export const metadata: Metadata = {
  title: {
    default: "Quantum Real Estate — Find Your Perfect Property",
    template: "%s | Quantum Real Estate",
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
    "Quantum Real Estate",
  ],
  authors: [{ name: "Quantum Real Estate" }],
  creator: "Quantum Real Estate",
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "Quantum Real Estate — Find Your Perfect Property",
    description:
      "Discover residential and commercial properties for sale and rent.",
    siteName: "Quantum Real Estate",
  },
  twitter: {
    card: "summary_large_image",
    title: "Quantum Real Estate — Find Your Perfect Property",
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
      </head>
      <body className="antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
