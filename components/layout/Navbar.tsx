"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, X, Search, Heart, Bell, User, LogOut, ChevronDown, Building2, Home, Map } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavbarProps {
  user?: {
    id: string;
    full_name: string;
    email: string;
    role: string;
    avatar_url?: string;
  } | null;
}

export default function Navbar({ user }: NavbarProps) {
  const [isScrolled, setIsScrolled]       = useState(false);
  const [isMobileOpen, setIsMobileOpen]   = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [glowActive, setGlowActive]       = useState(true);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (glowActive) {
      document.documentElement.classList.add("glow-teal");
    } else {
      document.documentElement.classList.remove("glow-teal");
    }
  }, [glowActive]);

  const navLinks = [
    { href: "/properties",        label: "Browse Properties" },
    { href: "/properties?listing_type=sale", label: "Buy" },
    { href: "/properties?listing_type=rent", label: "Rent" },
    { href: "/map",               label: "Map View" },
  ];

  const getDashboardLink = () => {
    if (!user) return "/login";
    if (user.role === "admin") return "/admin";
    if (user.role === "agent") return "/agent/dashboard";
    return "/dashboard";
  };

  return (
    <>
      <header
        className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        isScrolled
          ? "glass border-b border-white/20 shadow-glass"
          : "bg-transparent"
      )}
      role="banner"
    >
      <div className="container">
        <nav
          className="flex items-center justify-between"
          style={{ height: "var(--header-height)" }}
          aria-label="Main navigation"
        >
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 group"
            aria-label="Twahir Home"
          >
            <div className="w-9 h-9 rounded-lg bg-accent-gradient flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
              <Building2 className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <span className={cn(
              "font-heading font-700 text-xl",
              isScrolled ? "text-primary-500" : "text-white"
            )}>
              Twahir
            </span>
          </Link>

          {/* Desktop Nav Links */}
          <ul className="hidden md:flex items-center gap-1" role="list">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                    isScrolled
                      ? "text-gray-700 hover:text-primary-500 hover:bg-primary-50"
                      : "text-white/90 hover:text-white hover:bg-white/10"
                  )}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
            {/* Neumorphic Glow Toggle Switch */}
            <div className="flex items-center gap-2 mr-3">
              <span className="text-[10px] uppercase font-bold text-gray-400">Glow Accent</span>
              <button 
                onClick={() => setGlowActive(!glowActive)}
                className="w-10 h-5 rounded-full bg-[#121212] p-0.5 flex items-center cursor-pointer shadow-[inset_2px_2px_4px_#050505,inset_-2px_-2px_4px_#1f1f1f] border border-white/5"
                aria-label="Toggle Glow Theme"
              >
                <div className={cn(
                  "w-3.5 h-3.5 rounded-full transition-all duration-300 shadow-[1px_1px_3px_#050505,-1px_-1px_3px_#1f1f1f]",
                  glowActive ? "bg-[#00BCD4] translate-x-5" : "bg-gray-600 translate-x-0"
                )} />
              </button>
            </div>

            {user ? (
              <>
                {/* Favorites */}
                <Link
                  href="/favorites"
                  className={cn(
                    "btn btn-icon btn-ghost",
                    isScrolled ? "text-gray-600 hover:text-primary-500" : "text-white/80 hover:text-white"
                  )}
                  aria-label="Saved properties"
                >
                  <Heart className="w-5 h-5" />
                </Link>

                {/* Notifications */}
                <Link
                  href="/notifications"
                  className={cn(
                    "btn btn-icon btn-ghost relative",
                    isScrolled ? "text-gray-600 hover:text-primary-500" : "text-white/80 hover:text-white"
                  )}
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-accent-500 rounded-full" aria-label="Unread notifications" />
                </Link>

                {/* Profile Menu */}
                <div className="relative">
                  <button
                    id="profile-menu-button"
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200",
                      isScrolled
                        ? "hover:bg-primary-50 text-gray-700"
                        : "hover:bg-white/10 text-white"
                    )}
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    aria-expanded={isProfileOpen}
                    aria-haspopup="true"
                  >
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.full_name}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-accent-gradient flex items-center justify-center text-white text-sm font-600">
                        {user.full_name[0]?.toUpperCase()}
                      </div>
                    )}
                    <span className="text-sm font-medium hidden lg:block">
                      {user.full_name.split(" ")[0]}
                    </span>
                    <ChevronDown className={cn("w-4 h-4 transition-transform", isProfileOpen && "rotate-180")} />
                  </button>

                  {isProfileOpen && (
                    <div
                      className="absolute right-0 top-full mt-2 w-52 card p-1 animate-scale-in"
                      role="menu"
                      aria-labelledby="profile-menu-button"
                    >
                      <Link
                        href={getDashboardLink()}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 rounded-lg hover:bg-primary-50 hover:text-primary-500 transition-colors"
                        role="menuitem"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <User className="w-4 h-4" />
                        Dashboard
                      </Link>
                      <Link
                        href="/profile"
                        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 rounded-lg hover:bg-primary-50 hover:text-primary-500 transition-colors"
                        role="menuitem"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <User className="w-4 h-4" />
                        My Profile
                      </Link>
                      <div className="divider my-1" />
                      <form action="/api/v1/auth/logout" method="POST">
                        <button
                          type="submit"
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-error rounded-lg hover:bg-red-50 transition-colors"
                          role="menuitem"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign out
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(
                    "btn btn-ghost btn-sm",
                    isScrolled ? "text-primary-500" : "text-white hover:bg-white/10"
                  )}
                >
                  Sign in
                </Link>
                <Link href="/register" className="btn btn-primary btn-sm">
                  List Property
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            className={cn(
              "md:hidden btn btn-icon btn-ghost",
              isScrolled ? "text-gray-700" : "text-white"
            )}
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            aria-expanded={isMobileOpen}
            aria-label={isMobileOpen ? "Close menu" : "Open menu"}
          >
            {isMobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </nav>

        {/* Mobile Menu */}
        {isMobileOpen && (
          <div className="md:hidden glass border-t border-white/10 animate-fade-in-up">
            <ul className="flex flex-col p-4 gap-1" role="list">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="block px-4 py-3 text-gray-700 font-medium rounded-lg hover:bg-primary-50 hover:text-primary-500 transition-colors"
                    onClick={() => setIsMobileOpen(false)}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2 border-t border-gray-100 mt-2">
                {user ? (
                  <Link
                    href={getDashboardLink()}
                    className="block px-4 py-3 text-gray-700 font-medium rounded-lg hover:bg-primary-50"
                    onClick={() => setIsMobileOpen(false)}
                  >
                    Dashboard
                  </Link>
                ) : (
                  <div className="flex gap-2">
                    <Link href="/login"    className="btn btn-secondary flex-1">Sign in</Link>
                    <Link href="/register" className="btn btn-primary  flex-1">Register</Link>
                  </div>
                )}
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Click outside to close */}
      {(isProfileOpen || isMobileOpen) && (
        <div
          className="fixed inset-0 z-[-1]"
          onClick={() => { setIsProfileOpen(false); setIsMobileOpen(false); }}
          aria-hidden="true"
        />
      )}
    </header>

      {/* Neumorphic Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0D0D0D] border-t border-white/5 py-2 px-4 flex justify-around items-center shadow-[0_-8px_16px_#050505]">
        <Link href="/" className="flex flex-col items-center p-2 rounded-xl text-gray-400 active:text-[#00BCD4] hover:text-[#00BCD4] transition-all bg-[#121212] shadow-[4px_4px_8px_#050505,-4px_-4px_8px_#1f1f1f] border border-white/5 min-w-[60px]">
          <Home className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold uppercase">Home</span>
        </Link>
        <Link href="/properties" className="flex flex-col items-center p-2 rounded-xl text-gray-400 active:text-[#00BCD4] hover:text-[#00BCD4] transition-all bg-[#121212] shadow-[4px_4px_8px_#050505,-4px_-4px_8px_#1f1f1f] border border-white/5 min-w-[60px]">
          <Search className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold uppercase">Search</span>
        </Link>
        <Link href="/map" className="flex flex-col items-center p-2 rounded-xl text-gray-400 active:text-[#00BCD4] hover:text-[#00BCD4] transition-all bg-[#121212] shadow-[4px_4px_8px_#050505,-4px_-4px_8px_#1f1f1f] border border-white/5 min-w-[60px]">
          <Map className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold uppercase">Map</span>
        </Link>
        <Link href="/favorites" className="flex flex-col items-center p-2 rounded-xl text-gray-400 active:text-[#00BCD4] hover:text-[#00BCD4] transition-all bg-[#121212] shadow-[4px_4px_8px_#050505,-4px_-4px_8px_#1f1f1f] border border-white/5 min-w-[60px]">
          <Heart className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold uppercase">Favs</span>
        </Link>
        <Link href={getDashboardLink()} className="flex flex-col items-center p-2 rounded-xl text-gray-400 active:text-[#00BCD4] hover:text-[#00BCD4] transition-all bg-[#121212] shadow-[4px_4px_8px_#050505,-4px_-4px_8px_#1f1f1f] border border-white/5 min-w-[60px]">
          <User className="w-4.5 h-4.5" />
          <span className="text-[9px] mt-1 font-semibold uppercase">Profile</span>
        </Link>
      </div>
    </>
  );
}
