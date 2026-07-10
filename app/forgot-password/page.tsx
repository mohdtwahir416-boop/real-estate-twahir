"use client";

import Link from "next/link";
import { useState } from "react";
import { Building2, ArrowRight, ShieldCheck, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;
      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-8">
      <div className="w-full max-w-md card p-8 bg-white">
        {/* Logo */}
        <div className="flex flex-col items-center text-center mb-8">
          <Link href="/" className="flex items-center gap-2 mb-4" aria-label="Quantum Real Estate home">
            <div className="w-9 h-9 rounded-xl bg-accent-gradient flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <span className="font-heading font-700 text-xl text-primary-500">Quantum RE</span>
          </Link>
          <h1 className="text-2xl font-heading font-700 text-gray-900 mb-1">Forgot password?</h1>
          <p className="text-gray-500 text-sm">
            Enter your email address and we&apos;ll send you a link to reset your password.
          </p>
        </div>

        {error && (
          <div className="p-4 mb-4 text-sm text-error bg-red-50 rounded-lg border border-red-100" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="p-4 mb-4 text-sm text-success bg-green-50 rounded-lg border border-green-100 flex items-center gap-2" role="alert">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <span>If the email exists, a reset link has been sent. Please check your inbox.</span>
          </div>
        )}

        {!success && (
          <form onSubmit={handleSubmit} className="space-y-5" aria-label="Reset request form">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input pl-10"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full btn-lg"
            >
              {loading ? "Sending..." : "Send Reset Link"}
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        )}

        <div className="text-center mt-6">
          <Link href="/login" className="text-sm text-accent-500 hover:text-accent-600 font-medium transition-colors">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
