import { redirect } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PropertyForm from "@/components/property/PropertyForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "List Property — Quantum Real Estate",
};

export default async function NewListingPage() {
  const supabase = await createClient();

  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    redirect("/login");
  }

  // Get user profile role
  const { data: profile } = await supabase
    .from("users")
    .select("role, full_name, email, avatar_url")
    .eq("id", authUser.id)
    .single();

  if (!profile || (profile.role !== "agent" && profile.role !== "admin")) {
    redirect("/");
  }

  return (
    <>
      <Navbar user={{ id: authUser.id, full_name: profile.full_name, email: profile.email, role: profile.role, avatar_url: profile.avatar_url || undefined }} />
      <main className="min-h-screen bg-background pt-[var(--header-height)] pb-12">
        <div className="container py-8">
          <PropertyForm />
        </div>
      </main>
      <Footer />
    </>
  );
}
