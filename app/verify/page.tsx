"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, ShieldAlert, ArrowRight, CheckCircle2 } from "lucide-react";

export default function VerifyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const emailParam = searchParams.get("email");
    if (emailParam) {
      setEmail(emailParam);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/v1/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, type: "signup" }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to verify code");
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 2000);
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
          <h1 className="text-2xl font-heading font-700 text-gray-900 mb-1">Verify your email</h1>
          <p className="text-gray-500 text-sm">
            We sent a verification code (OTP) to your email. Enter it below to activate your account.
          </p>
        </div>

        {error && (
          <div className="p-4 mb-4 text-sm text-error bg-red-50 rounded-lg border border-red-100 flex items-center gap-2" role="alert">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 mb-4 text-sm text-success bg-green-50 rounded-lg border border-green-100 flex items-center gap-2" role="alert">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Verification successful! Redirecting to login...</span>
          </div>
        )}

        {!success && (
          <form onSubmit={handleSubmit} className="space-y-5" aria-label="Verification form">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="token" className="block text-sm font-medium text-gray-700 mb-1">
                Verification Code (OTP)
              </label>
              <input
                id="token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="input text-center text-lg font-heading tracking-widest"
                placeholder="123456"
                maxLength={6}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full btn-lg"
            >
              {loading ? "Verifying..." : "Verify OTP"}
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        )}

        <div className="text-center mt-6">
          <p className="text-sm text-gray-500">
            Didn&apos;t receive a code?{" "}
            <button
              onClick={async () => {
                setError(null);
                try {
                  const supabase = (await import("@/lib/supabase/client")).createClient();
                  const { error } = await supabase.auth.resend({
                    type: "signup",
                    email,
                  });
                  if (error) throw error;
                  alert("Verification email resent!");
                } catch (err: any) {
                  setError("Resend failed: " + err.message);
                }
              }}
              className="text-accent-500 hover:text-accent-600 font-medium hover:underline transition-colors"
            >
              Resend OTP
            </button>
          </p>
          <div className="mt-4 text-sm">
            <Link href="/login" className="text-gray-500 hover:text-gray-700">
              Return to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
