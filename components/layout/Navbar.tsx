"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import {
  Menu, X, Search, Heart, Bell, User, LogOut,
  ChevronDown, Building2, Home, Map,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/theme-context";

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

  const { glowActive, setGlowActive } = useTheme();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { href: "/properties",                        label: "Browse Properties" },
    { href: "/properties?listing_type=sale",      label: "Buy" },
    { href: "/properties?listing_type=rent",      label: "Rent" },
    { href: "/map",                               label: "Map View" },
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
            ? "glass border-b border-black/[0.06] shadow-sm bg-white/80"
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
            {/* ── Logo ── */}
            <Link
              href="/"
              className="flex items-center gap-2.5 group"
              aria-label="Quantum Real Estate Home"
            >
              <div className="w-9 h-9 rounded-xl bg-accent-gradient flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Building2 className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <span className={cn(
                "font-heading font-700 text-xl tracking-tight",
                isScrolled ? "text-primary-600" : "text-white"
              )}>
                Quantum RE
              </span>
            </Link>

            {/* ── Desktop Nav Links ── */}
            <ul className="hidden md:flex items-center gap-1" role="list">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                      isScrolled
                        ? "text-gray-700 hover:text-primary-600 hover:bg-primary-50"
                        : "text-white/90 hover:text-white hover:bg-white/15"
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            {/* ── Desktop Actions ── */}
            <div className="hidden md:flex items-center gap-3">
              {/* Glow Accent toggle */}
              <div className="flex items-center gap-1.5 mr-2">
                <span className={cn(
                  "text-[10px] uppercase font-bold tracking-wide",
                  isScrolled ? "text-gray-400" : "text-white/50"
                )}>
                  Glow
                </span>
                <button
                  onClick={() => setGlowActive(!glowActive)}
                  className={cn(
                    "w-10 h-5 rounded-full p-0.5 flex items-center cursor-pointer transition-all border",
                    glowActive
                      ? "bg-primary-500 border-primary-500"
                      : isScrolled
                        ? "bg-gray-200 border-gray-300"
                        : "bg-white/20 border-white/30"
                  )}
                  aria-label="Toggle glow accent"
                  aria-pressed={glowActive}
                >
                  <div className={cn(
                    "w-3.5 h-3.5 rounded-full transition-all duration-300 bg-white shadow-sm",
                    glowActive ? "translate-x-5" : "translate-x-0"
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
                      isScrolled ? "text-gray-600 hover:text-primary-600" : "text-white/80 hover:text-white"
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
                      isScrolled ? "text-gray-600 hover:text-primary-600" : "text-white/80 hover:text-white"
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
                          : "hover:bg-white/15 text-white"
                      )}
                      onClick={() => setIsProfileOpen(!isProfileOpen)}
                      aria-expanded={isProfileOpen}
                      aria-haspopup="true"
                    >
                      {user.avatar_url ? (
                        <img
                          src={user.avatar_url}
                          alt={user.full_name}
                          className="w-8 h-8 rounded-full object-cover ring-2 ring-primary-100"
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
                          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 rounded-lg hover:bg-primary-50 hover:text-primary-600 transition-colors"
                          role="menuitem"
                          onClick={() => setIsProfileOpen(false)}
                        >
                          <User className="w-4 h-4" />
                          Dashboard
                        </Link>
                        <Link
                          href="/profile"
                          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 rounded-lg hover:bg-primary-50 hover:text-primary-600 transition-colors"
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
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 rounded-lg hover:bg-red-50 transition-colors"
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
                      isScrolled ? "text-primary-600" : "text-white hover:bg-white/15"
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

            {/* ── Mobile Hamburger ── */}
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

          {/* ── Mobile Menu ── */}
          {isMobileOpen && (
            <div className="md:hidden glass border-t border-black/[0.06] animate-fade-in-up">
              <ul className="flex flex-col p-4 gap-1" role="list">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="block px-4 py-3 text-gray-700 font-medium rounded-lg hover:bg-primary-50 hover:text-primary-600 transition-colors"
                      onClick={() => setIsMobileOpen(false)}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}

                <li className="pt-2 border-t border-gray-100">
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

      {/* ── Mobile Bottom Navigation ── */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 py-2 px-4 flex justify-around items-center shadow-[0_-2px_12px_rgba(0,0,0,0.08)]">
        {[
          { href: "/",           Icon: Home,   label: "Home"   },
          { href: "/properties", Icon: Search, label: "Search" },
          { href: "/map",        Icon: Map,    label: "Map"    },
          { href: "/favorites",  Icon: Heart,  label: "Favs"   },
          { href: getDashboardLink(), Icon: User, label: "Profile" },
        ].map(({ href, Icon, label }) => (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center p-2 rounded-xl text-gray-400 hover:text-primary-600 transition-all min-w-[52px] hover:bg-primary-50"
          >
            <Icon className="w-5 h-5" />
            <span className="text-[9px] mt-1 font-semibold uppercase">{label}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
