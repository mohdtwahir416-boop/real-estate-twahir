import Link from "next/link";
import { Home, Search, ArrowLeft } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export default function NotFound() {
  return (
    <>
      <Navbar user={null} />
      <main className="min-h-screen bg-background flex items-center justify-center pt-[var(--header-height)]">
        <div className="container text-center py-20 animate-fade-in-up">
          {/* Illustration */}
          <div className="w-48 h-48 mx-auto mb-8 relative">
            <div className="absolute inset-0 bg-primary-50 rounded-full" aria-hidden="true" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-8xl font-heading font-800 text-primary-100 select-none" aria-hidden="true">
                404
              </span>
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <Search className="w-16 h-16 text-primary-300" aria-hidden="true" />
            </div>
          </div>

          <h1 className="text-4xl font-heading font-700 text-gray-900 mb-4">
            Page Not Found
          </h1>
          <p className="text-gray-500 mb-8 max-w-md mx-auto">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
            Let&apos;s get you back on track.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/" className="btn btn-primary">
              <Home className="w-4 h-4" aria-hidden="true" />
              Back to Home
            </Link>
            <Link href="/properties" className="btn btn-secondary">
              <Search className="w-4 h-4" aria-hidden="true" />
              Browse Properties
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
