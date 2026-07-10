"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, ArrowRight, User, ShieldCheck, Mail, Lock, Phone, UserCheck } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    role: "user", // 'user' or 'agent'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRoleSelect = (role: "user" | "agent") => {
    setFormData((prev) => ({ ...prev, role }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setSuccess(true);
      setTimeout(() => {
        router.push(`/verify?email=${encodeURIComponent(formData.email)}`);
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left: Form Panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 mb-8" aria-label="Quantum Real Estate home">
            <div className="w-9 h-9 rounded-xl bg-accent-gradient flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <span className="font-heading font-700 text-xl text-primary-600">Quantum RE</span>
          </Link>

          <h1 className="text-3xl font-heading font-700 text-gray-900 mb-2">Create an account</h1>
          <p className="text-gray-500 mb-6">Join Quantum Real Estate to list properties, manage inquiries, or save favorites.</p>

          {error && (
            <div className="p-4 mb-4 text-sm text-error bg-red-50 rounded-lg border border-red-100" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="p-4 mb-4 text-sm text-success bg-green-50 rounded-lg border border-green-100" role="alert">
              Registration successful! Redirecting to verification...
            </div>
          )}

          {!success && (
            <form onSubmit={handleSubmit} className="space-y-4" aria-label="Registration form">
              {/* Role Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Are you a Buyer/Seller or a Real Estate Agent?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleRoleSelect("user")}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${
                      formData.role === "user"
                        ? "border-accent-500 bg-blue-50/50 text-accent-700"
                        : "border-gray-200 bg-white hover:border-gray-300 text-gray-600"
                    }`}
                  >
                    <User className="w-6 h-6 mb-2" />
                    <span className="text-sm font-medium">Buyer/Seller</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoleSelect("agent")}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${
                      formData.role === "agent"
                        ? "border-accent-500 bg-blue-50/50 text-accent-700"
                        : "border-gray-200 bg-white hover:border-gray-300 text-gray-600"
                    }`}
                  >
                    <Building2 className="w-6 h-6 mb-2" />
                    <span className="text-sm font-medium">Agent</span>
                  </button>
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-1">
                  Full name
                </label>
                <div className="relative">
                  <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    id="full_name"
                    type="text"
                    name="full_name"
                    required
                    value={formData.full_name}
                    onChange={handleChange}
                    className="input pl-10"
                    placeholder="Enter your name"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    id="email"
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="input pl-10"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                  Phone number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    id="phone"
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="input pl-10"
                    placeholder="+91 99999 99999"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    id="password"
                    type="password"
                    name="password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="input pl-10"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full btn-lg mt-2"
              >
                {loading ? "Creating account..." : "Sign up"}
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}

          <p className="text-center text-sm text-gray-500 mt-6">
            Already have an account?{" "}
            <Link href="/login" className="text-accent-500 hover:text-accent-600 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Right: Visual Panel */}
      <div className="hidden lg:flex flex-1 bg-hero-gradient items-center justify-center p-12 relative overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-1/4 -left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 -right-10 w-64 h-64 bg-accent-400 rounded-full blur-3xl" />
        </div>
        <div className="relative text-primary-900 text-center max-w-xs">
          <ShieldCheck className="w-20 h-20 mx-auto mb-6 text-primary-600 animate-float" />
          <h2 className="text-2xl font-heading font-700 mb-3 text-primary-900">Verified Experience</h2>
          <p className="text-primary-700/80 text-sm leading-relaxed">
            Create listings, bookmark properties, send direct messages, and complete transactions securely on Quantum Real Estate.
          </p>
        </div>
      </div>
    </div>
  );
}
