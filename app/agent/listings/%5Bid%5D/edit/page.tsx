import { redirect, notFound } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PropertyForm from "@/components/property/PropertyForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Edit Property — Quantum Real Estate",
};

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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

  // Fetch the existing property details including location
  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select(`
      id, agent_id, title, description, property_type, listing_type, price, status,
      bedrooms, bathrooms, area_sqft, furnishing, amenities, year_built, floor_number, total_floors, parking_spaces,
      location:locations(id, city, state, country, pincode, latitude, longitude)
    `)
    .eq("id", id)
    .single();

  if (propertyError || !property) {
    notFound();
  }

  // Check agent permission
  if (profile.role === "agent") {
    const { data: agentProfile } = await supabase
      .from("agent_profiles")
      .select("id")
      .eq("user_id", authUser.id)
      .single();

    if (!agentProfile || property.agent_id !== agentProfile.id) {
      redirect("/agent/dashboard");
    }
  }

  return (
    <>
      <Navbar user={{ id: authUser.id, full_name: profile.full_name, email: profile.email, role: profile.role, avatar_url: profile.avatar_url || undefined }} />
      <main className="min-h-screen bg-background pt-[var(--header-height)] pb-12">
        <div className="container py-8">
          <PropertyForm initialData={property} isEdit={true} />
        </div>
      </main>
      <Footer />
    </>
  );
}
