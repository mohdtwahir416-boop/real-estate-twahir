"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { User, Phone, Mail, Award, BookOpen, Save, Loader2, Building2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    avatar_url: "",
    bio: "",
    license_no: "",
    experience_years: "",
  });

  useEffect(() => {
    async function fetchProfile() {
      try {
        const response = await fetch("/api/v1/auth/profile");
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch profile");
        }
        
        setProfile(data);
        setFormData({
          full_name: data.full_name || "",
          phone: data.phone || "",
          avatar_url: data.avatar_url || "",
          bio: data.agent_profile?.bio || "",
          license_no: data.agent_profile?.license_no || "",
          experience_years: data.agent_profile?.experience_years !== undefined ? String(data.agent_profile.experience_years) : "",
        });
      } catch (err: any) {
        setError(err.message);
        if (err.message.includes("Unauthorized")) {
          router.push("/login?redirectTo=/profile");
        }
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const payload: any = {
        full_name: formData.full_name,
        phone: formData.phone || null,
        avatar_url: formData.avatar_url || null,
      };

      if (profile.role === "agent") {
        payload.bio = formData.bio || null;
        payload.license_no = formData.license_no || null;
        payload.experience_years = formData.experience_years ? parseInt(formData.experience_years) : 0;
      }

      const response = await fetch("/api/v1/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      
      // Update local profile state
      setProfile((prev: any) => ({
        ...prev,
        full_name: formData.full_name,
        phone: formData.phone,
        avatar_url: formData.avatar_url,
        agent_profile: prev.role === "agent" ? {
          ...prev.agent_profile,
          bio: formData.bio,
          license_no: formData.license_no,
          experience_years: formData.experience_years ? parseInt(formData.experience_years) : 0,
        } : undefined
      }));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary-500 mb-2" />
        <p className="text-gray-500 text-sm">Loading your profile...</p>
      </div>
    );
  }

  const navUser = profile ? {
    id: profile.id,
    full_name: profile.full_name,
    email: profile.email,
    role: profile.role,
    avatar_url: profile.avatar_url || undefined,
  } : undefined;

  return (
    <>
      <Navbar user={navUser} />
      
      <main className="min-h-screen bg-background pt-[var(--header-height)] pb-16">
        <div className="container max-w-2xl py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-heading font-700 text-gray-900">Account Settings</h1>
            <p className="text-gray-500 text-sm mt-1">Update your public profile and account details.</p>
          </div>

          <form onSubmit={handleSubmit} className="card p-6 bg-white space-y-6">
            {error && (
              <div className="p-4 text-sm text-error bg-red-50 rounded-lg border border-red-100">
                {error}
              </div>
            )}

            {success && (
              <div className="p-4 text-sm text-success bg-green-50 rounded-lg border border-green-100">
                Profile updated successfully!
              </div>
            )}

            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="text-lg font-heading font-600 text-gray-800 border-b border-gray-100 pb-2">
                Basic Information
              </h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    disabled
                    value={profile.email}
                    className="input pl-10 bg-gray-50 text-gray-500 cursor-not-allowed"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">Email cannot be changed.</p>
              </div>

              <div>
                <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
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

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">Phone number</label>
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

              <div>
                <label htmlFor="avatar_url" className="block text-sm font-medium text-gray-700 mb-1">Avatar Image URL (Optional)</label>
                <input
                  id="avatar_url"
                  type="text"
                  name="avatar_url"
                  value={formData.avatar_url}
                  onChange={handleChange}
                  className="input"
                  placeholder="https://example.com/avatar.jpg"
                />
              </div>
            </div>

            {/* Agent Specific Info */}
            {profile.role === "agent" && (
              <div className="space-y-4 pt-4 border-t border-gray-100">
                <h3 className="text-lg font-heading font-600 text-gray-800 border-b border-gray-100 pb-2">
                  Agent Profile details
                </h3>

                <div>
                  <label htmlFor="license_no" className="block text-sm font-medium text-gray-700 mb-1">License number</label>
                  <div className="relative">
                    <Award className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      id="license_no"
                      type="text"
                      name="license_no"
                      value={formData.license_no}
                      onChange={handleChange}
                      className="input pl-10"
                      placeholder="e.g. RE-12345-BG"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="experience_years" className="block text-sm font-medium text-gray-700 mb-1">Years of experience</label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      id="experience_years"
                      type="number"
                      name="experience_years"
                      value={formData.experience_years}
                      onChange={handleChange}
                      className="input pl-10"
                      placeholder="e.g. 5"
                      min={0}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-1">Professional Bio</label>
                  <div className="relative">
                    <BookOpen className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                    <textarea
                      id="bio"
                      name="bio"
                      rows={4}
                      value={formData.bio}
                      onChange={handleChange}
                      className="input pl-10 h-auto resize-none"
                      placeholder="Briefly introduce yourself, your areas of expertise, etc."
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <Link 
                href={profile.role === "agent" ? "/agent/dashboard" : "/dashboard"}
                className="btn btn-secondary"
              >
                Back to Dashboard
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="btn btn-primary"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </>
  );
}
