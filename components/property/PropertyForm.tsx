"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Home, MapPin, Sparkles, Building2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import ImageUploader from "./ImageUploader";

interface PropertyFormProps {
  initialData?: any;
  isEdit?: boolean;
}

export default function PropertyForm({ initialData, isEdit = false }: PropertyFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: initialData?.title || "",
    description: initialData?.description || "",
    property_type: initialData?.property_type || "apartment",
    listing_type: initialData?.listing_type || "sale",
    price: initialData?.price || "",
    bedrooms: initialData?.bedrooms || "",
    bathrooms: initialData?.bathrooms || "",
    area_sqft: initialData?.area_sqft || "",
    furnishing: initialData?.furnishing || "unfurnished",
    amenities: initialData?.amenities || [],
    year_built: initialData?.year_built || "",
    parking_spaces: initialData?.parking_spaces || 0,
    floor_number: initialData?.floor_number || "",
    total_floors: initialData?.total_floors || "",
    city: initialData?.location?.city || "",
    state: initialData?.location?.state || "",
    country: initialData?.location?.country || "India",
    pincode: initialData?.location?.pincode || "",
    latitude: initialData?.location?.latitude || "",
    longitude: initialData?.location?.longitude || "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableAmenities = [
    "Swimming Pool", "Gymnasium", "Power Backup", "Clubhouse", "24x7 Security",
    "Reserved Parking", "Visitor Parking", "Children's Play Area", "Lush Gardens",
    "Air Conditioning", "WiFi", "Intercom", "Elevator", "Balcony", "Private Garden"
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAmenityToggle = (amenity: string) => {
    setFormData((prev) => {
      const active = prev.amenities.includes(amenity);
      return {
        ...prev,
        amenities: active
          ? prev.amenities.filter((a: string) => a !== amenity)
          : [...prev.amenities, amenity]
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Format request payload
    const payload = {
      ...formData,
      price: parseFloat(formData.price as string),
      bedrooms: formData.bedrooms ? parseInt(formData.bedrooms as string) : null,
      bathrooms: formData.bathrooms ? parseInt(formData.bathrooms as string) : null,
      area_sqft: formData.area_sqft ? parseFloat(formData.area_sqft as string) : null,
      year_built: formData.year_built ? parseInt(formData.year_built as string) : null,
      parking_spaces: parseInt(formData.parking_spaces as string),
      floor_number: formData.floor_number ? parseInt(formData.floor_number as string) : null,
      total_floors: formData.total_floors ? parseInt(formData.total_floors as string) : null,
      latitude: formData.latitude ? parseFloat(formData.latitude as string) : null,
      longitude: formData.longitude ? parseFloat(formData.longitude as string) : null,
    };

    try {
      const url = isEdit ? `/api/v1/properties/${initialData.id}` : "/api/v1/properties";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to save property");
      }

      router.push(`/agent/dashboard`);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl mx-auto p-6 bg-white card shadow-card">
      <div className="flex items-center gap-3 pb-6 border-b border-gray-100">
        <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center">
          <Building2 className="w-6 h-6 text-primary-500" />
        </div>
        <div>
          <h2 className="text-2xl font-heading font-700 text-gray-900">
            {isEdit ? "Edit Property Listing" : "Create Property Listing"}
          </h2>
          <p className="text-sm text-gray-500">Provide accurate details to attract buyers.</p>
        </div>
      </div>

      {error && (
        <div className="p-4 text-sm text-error bg-red-50 rounded-lg border border-red-100">
          {error}
        </div>
      )}

      {/* 1. Basic Info */}
      <section className="space-y-4">
        <h3 className="text-lg font-heading font-600 text-gray-800 flex items-center gap-2 border-l-4 border-accent-500 pl-3">
          <Home className="w-5 h-5 text-accent-500" /> Basic Details
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">Property Title</label>
            <input
              id="title"
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              className="input"
              placeholder="e.g. Luxurious 3 BHK Apartment in Bandra"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              id="description"
              name="description"
              rows={4}
              value={formData.description}
              onChange={handleChange}
              className="input h-auto resize-none"
              placeholder="Describe the main highlights of the property, neighborhood benefits, connectivity, etc."
            />
          </div>

          <div>
            <label htmlFor="property_type" className="block text-sm font-medium text-gray-700 mb-1">Property Type</label>
            <select
              id="property_type"
              name="property_type"
              value={formData.property_type}
              onChange={handleChange}
              className="input"
            >
              <option value="apartment">Apartment</option>
              <option value="villa">Villa</option>
              <option value="plot">Plot</option>
              <option value="commercial">Commercial</option>
            </select>
          </div>

          <div>
            <label htmlFor="listing_type" className="block text-sm font-medium text-gray-700 mb-1">Listing Type</label>
            <select
              id="listing_type"
              name="listing_type"
              value={formData.listing_type}
              onChange={handleChange}
              className="input"
            >
              <option value="sale">For Sale (Buy)</option>
              <option value="rent">For Rent</option>
            </select>
          </div>

          <div>
            <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">Price (₹ INR)</label>
            <input
              id="price"
              type="number"
              name="price"
              required
              value={formData.price}
              onChange={handleChange}
              className="input"
              placeholder="e.g. 15000000"
            />
          </div>

          <div>
            <label htmlFor="area_sqft" className="block text-sm font-medium text-gray-700 mb-1">Super Area (sq. ft.)</label>
            <input
              id="area_sqft"
              type="number"
              name="area_sqft"
              value={formData.area_sqft}
              onChange={handleChange}
              className="input"
              placeholder="e.g. 1250"
            />
          </div>
        </div>
      </section>

      {/* 2. Specific Stats (BHK, Bathrooms, Furnishing) */}
      {formData.property_type !== "plot" && (
        <section className="space-y-4 pt-4 border-t border-gray-100">
          <h3 className="text-lg font-heading font-600 text-gray-800 flex items-center gap-2 border-l-4 border-accent-500 pl-3">
            <Sparkles className="w-5 h-5 text-accent-500" /> Specifications
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {formData.property_type !== "commercial" && (
              <div>
                <label htmlFor="bedrooms" className="block text-sm font-medium text-gray-700 mb-1">Bedrooms (BHK)</label>
                <input
                  id="bedrooms"
                  type="number"
                  name="bedrooms"
                  value={formData.bedrooms}
                  onChange={handleChange}
                  className="input"
                  placeholder="e.g. 3"
                />
              </div>
            )}

            <div>
              <label htmlFor="bathrooms" className="block text-sm font-medium text-gray-700 mb-1">Bathrooms</label>
              <input
                id="bathrooms"
                type="number"
                name="bathrooms"
                value={formData.bathrooms}
                onChange={handleChange}
                className="input"
                placeholder="e.g. 3"
              />
            </div>

            <div>
              <label htmlFor="furnishing" className="block text-sm font-medium text-gray-700 mb-1">Furnishing</label>
              <select
                id="furnishing"
                name="furnishing"
                value={formData.furnishing}
                onChange={handleChange}
                className="input"
              >
                <option value="unfurnished">Unfurnished</option>
                <option value="semi_furnished">Semi-Furnished</option>
                <option value="furnished">Furnished</option>
              </select>
            </div>

            <div>
              <label htmlFor="parking_spaces" className="block text-sm font-medium text-gray-700 mb-1">Parking Spaces</label>
              <input
                id="parking_spaces"
                type="number"
                name="parking_spaces"
                value={formData.parking_spaces}
                onChange={handleChange}
                className="input"
                placeholder="e.g. 1"
              />
            </div>
          </div>
        </section>
      )}

      {/* 3. Location */}
      <section className="space-y-4 pt-4 border-t border-gray-100">
        <h3 className="text-lg font-heading font-600 text-gray-800 flex items-center gap-2 border-l-4 border-accent-500 pl-3">
          <MapPin className="w-5 h-5 text-accent-500" /> Location Details
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1">City</label>
            <input
              id="city"
              type="text"
              name="city"
              required
              value={formData.city}
              onChange={handleChange}
              className="input"
              placeholder="e.g. Mumbai"
            />
          </div>

          <div>
            <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-1">State</label>
            <input
              id="state"
              type="text"
              name="state"
              required
              value={formData.state}
              onChange={handleChange}
              className="input"
              placeholder="e.g. Maharashtra"
            />
          </div>

          <div>
            <label htmlFor="pincode" className="block text-sm font-medium text-gray-700 mb-1">Pincode</label>
            <input
              id="pincode"
              type="text"
              name="pincode"
              value={formData.pincode}
              onChange={handleChange}
              className="input"
              placeholder="e.g. 400001"
            />
          </div>

          <div>
            <label htmlFor="latitude" className="block text-sm font-medium text-gray-700 mb-1">Latitude (Optional)</label>
            <input
              id="latitude"
              type="text"
              name="latitude"
              value={formData.latitude}
              onChange={handleChange}
              className="input"
              placeholder="e.g. 19.076"
            />
          </div>

          <div>
            <label htmlFor="longitude" className="block text-sm font-medium text-gray-700 mb-1">Longitude (Optional)</label>
            <input
              id="longitude"
              type="text"
              name="longitude"
              value={formData.longitude}
              onChange={handleChange}
              className="input"
              placeholder="e.g. 72.877"
            />
          </div>
        </div>
      </section>

      {/* 4. Amenities Checklist */}
      <section className="space-y-4 pt-4 border-t border-gray-100">
        <h3 className="text-lg font-heading font-600 text-gray-800 flex items-center gap-2 border-l-4 border-accent-500 pl-3">
          <Sparkles className="w-5 h-5 text-accent-500" /> Amenities
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {availableAmenities.map((amenity) => (
            <label
              key={amenity}
              className={cn(
                "flex items-center gap-2.5 p-3 rounded-lg border text-sm font-medium cursor-pointer transition-all hover:bg-gray-50",
                formData.amenities.includes(amenity)
                  ? "border-accent-500 bg-blue-50/20 text-accent-700"
                  : "border-gray-200 text-gray-600"
              )}
            >
              <input
                type="checkbox"
                checked={formData.amenities.includes(amenity)}
                onChange={() => handleAmenityToggle(amenity)}
                className="rounded border-gray-300 text-accent-600 focus:ring-accent-500"
              />
              {amenity}
            </label>
          ))}
        </div>
      </section>

      {isEdit && (
        <section className="space-y-4 pt-4 border-t border-gray-100">
          <ImageUploader propertyId={initialData.id} />
        </section>
      )}

      {/* Actions */}
      <div className="flex gap-4 justify-end pt-6 border-t border-gray-100 items-center">
        {isEdit && (
          <button
            type="button"
            onClick={async () => {
              if (confirm("Are you sure you want to delete this property listing? This action cannot be undone.")) {
                setLoading(true);
                try {
                  const res = await fetch(`/api/v1/properties/${initialData.id}`, {
                    method: "DELETE",
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Failed to delete property");
                  router.push("/agent/listings");
                  router.refresh();
                } catch (err: any) {
                  setError(err.message);
                } finally {
                  setLoading(false);
                }
              }
            }}
            disabled={loading}
            className="btn bg-red-600 hover:bg-red-700 text-white btn-lg mr-auto flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            Delete Listing
          </button>
        )}
        <button
          type="button"
          onClick={() => router.back()}
          className="btn btn-secondary btn-lg"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary btn-lg"
        >
          {loading ? "Saving listing..." : isEdit ? "Update Listing" : "Submit Listing"}
        </button>
      </div>
    </form>
  );
}
