import Link from "next/link";
import { Building2, Mail, Phone, MapPin, Globe, MessageSquare, Camera, Briefcase, ArrowRight } from "lucide-react";

const footerLinks = {
  properties: [
    { href: "/properties?listing_type=sale", label: "Properties for Sale" },
    { href: "/properties?listing_type=rent", label: "Properties for Rent" },
    { href: "/properties?property_type=apartment", label: "Apartments" },
    { href: "/properties?property_type=villa",     label: "Villas" },
    { href: "/properties?property_type=commercial", label: "Commercial" },
    { href: "/map", label: "Map View" },
  ],
  company: [
    { href: "/about",   label: "About Twahir" },
    { href: "/agents",  label: "Our Agents" },
    { href: "/blog",    label: "Blog" },
    { href: "/careers", label: "Careers" },
    { href: "/contact", label: "Contact Us" },
  ],
  legal: [
    { href: "/privacy",  label: "Privacy Policy" },
    { href: "/terms",    label: "Terms of Service" },
    { href: "/cookies",  label: "Cookie Policy" },
    { href: "/sitemap",  label: "Sitemap" },
  ],
};

export default function Footer() {
  return (
    <footer className="bg-primary-900 text-white" role="contentinfo">
      {/* Newsletter Section */}
      <div className="border-b border-white/10">
        <div className="container section-sm">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-heading font-700 mb-1">Stay Updated</h3>
              <p className="text-white/70 text-sm">Get the latest property listings and market insights.</p>
            </div>
            <form className="flex gap-2 w-full md:w-auto" aria-label="Newsletter signup">
              <input
                type="email"
                placeholder="Enter your email"
                className="input flex-1 md:w-72 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:border-accent-400"
                aria-label="Email address"
              />
              <button type="submit" className="btn btn-accent" aria-label="Subscribe to newsletter">
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="container section">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4" aria-label="Twahir home">
              <div className="w-9 h-9 rounded-lg bg-accent-gradient flex items-center justify-center">
                <Building2 className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <span className="font-heading font-700 text-xl">Twahir</span>
            </Link>
            <p className="text-white/60 text-sm leading-relaxed mb-6 max-w-xs">
              Your trusted partner in finding the perfect property. Modern, reliable, and innovative real estate solutions.
            </p>

            {/* Contact */}
            <ul className="space-y-2" role="list">
              <li className="flex items-center gap-2 text-sm text-white/60">
                <MapPin className="w-4 h-4 text-accent-400 shrink-0" aria-hidden="true" />
                Mumbai, Maharashtra, India
              </li>
              <li className="flex items-center gap-2 text-sm text-white/60">
                <Phone className="w-4 h-4 text-accent-400 shrink-0" aria-hidden="true" />
                <a href="tel:+918000000000" className="hover:text-white transition-colors">+91 800 000 0000</a>
              </li>
              <li className="flex items-center gap-2 text-sm text-white/60">
                <Mail className="w-4 h-4 text-accent-400 shrink-0" aria-hidden="true" />
                <a href="mailto:hello@twahir.com" className="hover:text-white transition-colors">hello@twahir.com</a>
              </li>
            </ul>

            {/* Socials */}
            <div className="flex gap-3 mt-6" role="list" aria-label="Social media links">
              {[
                { Icon: Globe,         href: "#", label: "Facebook"  },
                { Icon: MessageSquare, href: "#", label: "Twitter"   },
                { Icon: Camera,        href: "#", label: "Instagram" },
                { Icon: Briefcase,     href: "#", label: "LinkedIn"  },
              ].map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-accent-500 flex items-center justify-center transition-colors duration-200"
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-heading font-600 text-sm uppercase tracking-wider text-white/40 mb-4">Properties</h4>
            <ul className="space-y-2" role="list">
              {footerLinks.properties.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-white/60 hover:text-white transition-colors duration-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-600 text-sm uppercase tracking-wider text-white/40 mb-4">Company</h4>
            <ul className="space-y-2" role="list">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-white/60 hover:text-white transition-colors duration-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-600 text-sm uppercase tracking-wider text-white/40 mb-4">Legal</h4>
            <ul className="space-y-2" role="list">
              {footerLinks.legal.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-white/60 hover:text-white transition-colors duration-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3 py-4">
            <p className="text-xs text-white/40">
              © {new Date().getFullYear()} Twahir Real Estate. All rights reserved.
            </p>
            <div className="flex items-center gap-1 text-xs text-white/40">
              <span>Built with</span>
              <span className="text-red-400" aria-label="love">♥</span>
              <span>in India</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
