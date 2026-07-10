import Link from "next/link";
import {
  Building2, Mail, Phone, MapPin,
  Globe, MessageSquare, Camera, Briefcase, ArrowRight,
} from "lucide-react";

const footerLinks = {
  properties: [
    { href: "/properties?listing_type=sale",         label: "Properties for Sale" },
    { href: "/properties?listing_type=rent",         label: "Properties for Rent" },
    { href: "/properties?property_type=apartment",   label: "Apartments" },
    { href: "/properties?property_type=villa",       label: "Villas" },
    { href: "/properties?property_type=commercial",  label: "Commercial" },
    { href: "/map",                                  label: "Map View" },
  ],
  company: [
    { href: "/about",   label: "About Quantum RE" },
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
    <footer className="bg-gray-50 text-gray-800 border-t border-gray-200/80" role="contentinfo">
      {/* Newsletter */}
      <div className="border-b border-gray-200/80">
        <div className="container section-sm">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-xl font-heading font-700 mb-1 text-gray-900">Stay Updated</h3>
              <p className="text-gray-600 text-sm">Get the latest property listings and market insights.</p>
            </div>
            <form className="flex gap-2 w-full md:w-auto" aria-label="Newsletter signup">
              <input
                type="email"
                placeholder="Enter your email"
                className="input flex-1 md:w-72 bg-white border-gray-300 text-gray-800 placeholder:text-gray-400 focus:border-primary-500"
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
            <Link href="/" className="flex items-center gap-2.5 mb-4" aria-label="Quantum Real Estate home">
              <div className="w-9 h-9 rounded-xl bg-accent-gradient flex items-center justify-center shadow-md">
                <Building2 className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <span className="font-heading font-700 text-xl text-gray-900">Quantum Real Estate</span>
            </Link>
            <p className="text-gray-600 text-sm leading-relaxed mb-6 max-w-xs">
              Your trusted partner in finding the perfect property. Modern, reliable, and innovative real estate solutions.
            </p>

            {/* Contact */}
            <ul className="space-y-2.5" role="list">
              <li className="flex items-center gap-2 text-sm text-gray-600">
                <MapPin className="w-4 h-4 text-primary-600 shrink-0" aria-hidden="true" />
                Mangalore, Karnataka, India
              </li>
              <li className="flex items-center gap-2 text-sm text-gray-600">
                <Phone className="w-4 h-4 text-primary-600 shrink-0" aria-hidden="true" />
                <a href="tel:+919108615519" className="hover:text-primary-600 transition-colors">
                  +91 9108615519
                </a>
              </li>
              <li className="flex items-center gap-2 text-sm text-gray-600">
                <Mail className="w-4 h-4 text-primary-600 shrink-0" aria-hidden="true" />
                <a href="mailto:quantumstudio416@gmail.com" className="hover:text-primary-600 transition-colors">
                  quantumstudio416@gmail.com
                </a>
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
                  className="w-9 h-9 rounded-lg bg-gray-200 hover:bg-primary-500 hover:text-white text-gray-600 flex items-center justify-center transition-colors duration-200"
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-heading font-600 text-sm uppercase tracking-wider text-gray-400 mb-4">Properties</h4>
            <ul className="space-y-2" role="list">
              {footerLinks.properties.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-gray-600 hover:text-primary-600 transition-colors duration-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-600 text-sm uppercase tracking-wider text-gray-400 mb-4">Company</h4>
            <ul className="space-y-2" role="list">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-gray-600 hover:text-primary-600 transition-colors duration-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-600 text-sm uppercase tracking-wider text-gray-400 mb-4">Legal</h4>
            <ul className="space-y-2" role="list">
              {footerLinks.legal.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-gray-600 hover:text-primary-600 transition-colors duration-200">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-gray-200/80">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3 py-4">
            <p className="text-xs text-gray-400">
              © {new Date().getFullYear()} Quantum Real Estate. All rights reserved.
            </p>
            <div className="flex items-center gap-1 text-xs text-gray-400">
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
