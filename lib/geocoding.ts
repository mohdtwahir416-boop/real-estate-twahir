export interface GeocodeResult {
  latitude: number;
  longitude: number;
  city?: string;
  state?: string;
  country?: string;
  display_name: string;
}

/**
 * Geocodes an address string to coordinates (latitude, longitude)
 */
export async function geocode(query: string): Promise<GeocodeResult | null> {
  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || process.env.MAPBOX_TOKEN;
  const isMapboxConfigured = mapboxToken && mapboxToken !== "pk.your-mapbox-public-token";

  if (isMapboxConfigured) {
    try {
      const url = `https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(
        query
      )}&access_token=${mapboxToken}&limit=1`;
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        if (data.features && data.features.length > 0) {
          const feature = data.features[0];
          const [lng, lat] = feature.geometry.coordinates;
          
          // Try to extract city/state context if available
          let city = "";
          let state = "";
          let country = "";
          
          if (feature.properties?.context) {
            city = feature.properties.context.place?.name || "";
            state = feature.properties.context.region?.name || "";
            country = feature.properties.context.country?.name || "";
          }

          return {
            latitude: lat,
            longitude: lng,
            city,
            state,
            country,
            display_name: feature.properties.full_address || feature.properties.name || query,
          };
        }
      }
    } catch (e) {
      console.error("Mapbox forward geocoding failed, falling back to Nominatim:", e);
    }
  }

  // Fallback to Nominatim (OpenStreetMap)
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      query
    )}&format=json&limit=1`;
    
    const response = await fetch(url, {
      headers: {
        "User-Agent": "QuantumRealEstatePlatform/1.0 (quantumstudio416@gmail.com)",
      },
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.length > 0) {
        const result = data[0];
        return {
          latitude: parseFloat(result.lat),
          longitude: parseFloat(result.lon),
          display_name: result.display_name,
        };
      }
    }
  } catch (e) {
    console.error("Nominatim forward geocoding failed:", e);
  }

  return null;
}

/**
 * Reverse geocodes coordinates (latitude, longitude) to address information
 */
export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<GeocodeResult | null> {
  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || process.env.MAPBOX_TOKEN;
  const isMapboxConfigured = mapboxToken && mapboxToken !== "pk.your-mapbox-public-token";

  if (isMapboxConfigured) {
    try {
      const url = `https://api.mapbox.com/search/geocode/v6/reverse?longitude=${lng}&latitude=${lat}&access_token=${mapboxToken}&limit=1`;
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        if (data.features && data.features.length > 0) {
          const feature = data.features[0];
          return {
            latitude: lat,
            longitude: lng,
            display_name: feature.properties.full_address || feature.properties.name || `${lat}, ${lng}`,
          };
        }
      }
    } catch (e) {
      console.error("Mapbox reverse geocoding failed, falling back to Nominatim:", e);
    }
  }

  // Fallback to Nominatim
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "QuantumRealEstatePlatform/1.0 (quantumstudio416@gmail.com)",
      },
    });

    if (response.ok) {
      const data = await response.json();
      if (data) {
        const address = data.address || {};
        return {
          latitude: lat,
          longitude: lng,
          city: address.city || address.town || address.village || address.suburb || "",
          state: address.state || "",
          country: address.country || "",
          display_name: data.display_name || `${lat}, ${lng}`,
        };
      }
    }
  } catch (e) {
    console.error("Nominatim reverse geocoding failed:", e);
  }

  return null;
}
