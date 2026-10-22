function distanceKm(lat1, lon1, lat2, lon2) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function searchHospitals(lat, lon) {
  const query = `[out:json];(node["amenity"="hospital"](around:10000,${lat},${lon});way["amenity"="hospital"](around:10000,${lat},${lon});relation["amenity"="hospital"](around:10000,${lat},${lon}););out center;`;
  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!response.ok) throw new Error("Hospital service is busy. Try again later.");
  const data = await response.json();
  const results = (Array.isArray(data.elements) ? data.elements : [])
    .filter((item) => item.tags?.name?.trim())
    .map((item) => {
      const hospitalLat = item.lat ?? item.center?.lat;
      const hospitalLon = item.lon ?? item.center?.lon;
      if (hospitalLat == null || hospitalLon == null) return null;
      const tags = item.tags || {};
      const address = [tags["addr:housenumber"], tags["addr:street"], tags["addr:suburb"], tags["addr:city"], tags["addr:postcode"]].filter(Boolean).join(", ");
      return {
        id: `${item.type}-${item.id}`,
        name: tags.name,
        address: tags["addr:full"] || address || "Address unavailable",
        phone: tags["contact:phone"] || tags.phone || "",
        website: tags["contact:website"] || tags.website || "",
        lat: Number(hospitalLat),
        lon: Number(hospitalLon),
        distance: distanceKm(lat, lon, Number(hospitalLat), Number(hospitalLon)),
      };
    }).filter(Boolean);
  const unique = [...new Map(results.map((hospital) => [hospital.id, hospital])).values()];
  return unique.filter((hospital) => hospital.distance <= 10).sort((a, b) => a.distance - b.distance);
}

export async function geocodePlace(place) {
  for (const query of [place, `${place}, Chhattisgarh, India`]) {
    const params = new URLSearchParams({ format: "jsonv2", q: query, limit: "1", countrycodes: "in" });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
    if (!response.ok) throw new Error("Location service is unavailable. Try again later.");
    const locations = await response.json();
    if (locations.length) return locations[0];
  }
  throw new Error("Location not found. Try a more specific area, city or PIN code.");
}
