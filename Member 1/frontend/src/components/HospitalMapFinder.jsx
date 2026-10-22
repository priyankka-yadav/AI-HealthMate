import { useEffect, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { geocodePlace, searchHospitals } from "../../../../Member 4/hospital-finder/src/hospitalSearch.js";
import "leaflet/dist/leaflet.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function MapUpdater({ position }) {
  const map = useMap();
  useEffect(() => { if (position) map.setView(position, 13); }, [map, position]);
  return null;
}

export default function HospitalMapFinder() {
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState(null);
  const [label, setLabel] = useState("");
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runSearch(lat, lon, locationLabel) {
    setLoading(true); setError(""); setPosition([lat, lon]); setLabel(locationLabel);
    try {
      const results = await searchHospitals(lat, lon);
      setHospitals(results);
      if (!results.length) setError("No mapped hospitals found within 10 km. Try another location.");
    } catch (err) { setError(err.message || "Unable to load hospitals."); setHospitals([]); }
    finally { setLoading(false); }
  }

  async function submitPlace(event) {
    event.preventDefault();
    if (!query.trim()) { setError("Enter a city, area, landmark or PIN code."); return; }
    setLoading(true); setError(""); setHospitals([]); setPosition(null); setLabel("");
    try {
      const place = await geocodePlace(query.trim());
      await runSearch(Number(place.lat), Number(place.lon), place.display_name || query.trim());
    } catch (err) { setError(err.message || "Unable to search this location."); setLoading(false); }
  }

  function useGps() {
    if (!navigator.geolocation) { setError("Your browser does not support location services."); return; }
    setLoading(true); setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => runSearch(coords.latitude, coords.longitude, "Current GPS location"),
      (err) => { setLoading(false); setError(err.code === 1 ? "Location permission denied. Use manual search instead." : err.code === 3 ? "Location request timed out. Please try again." : "Unable to get your location. Try manual search."); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 },
    );
  }

  return <section className="hospital-map-finder" aria-labelledby="hospital-map-title">
    <div className="hospital-map-heading">
      <div><span>HOSPITAL MAP</span><h2 id="hospital-map-title">Find hospitals by place or GPS</h2>
        <p>Live hospital listings from OpenStreetMap, within 10 km of the selected location.</p></div>
      <button type="button" className="location-button" onClick={useGps} disabled={loading}>{loading ? "Searching…" : "Use My Location"}</button>
    </div>
    <form className="hospital-place-search" onSubmit={submitPlace}>
      <input aria-label="City, area, landmark or PIN code" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Enter city, area, landmark or PIN code" disabled={loading} />
      <button type="submit" disabled={loading}>{loading ? "Searching…" : "Search hospitals"}</button>
    </form>
    {label && <p className="hospital-map-label">Selected location: {label}</p>}
    {error && <p className="hospital-map-message" role="status">{error}</p>}
    {loading && <p className="hospital-map-message" role="status">Searching for nearby hospitals…</p>}
    <div className="hospital-map-layout">
      <div className="hospital-map-canvas">
        <MapContainer center={position || [20.5937, 78.9629]} zoom={position ? 13 : 5} scrollWheelZoom className="hospital-leaflet-map">
          <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {position && <><MapUpdater position={position} /><Marker position={position}><Popup>{label}</Popup></Marker></>}
          {hospitals.map((hospital) => <Marker key={hospital.id} position={[hospital.lat, hospital.lon]}><Popup><strong>{hospital.name}</strong><br />{hospital.distance.toFixed(2)} km away</Popup></Marker>)}
        </MapContainer>
      </div>
      <div className="hospital-map-results" aria-live="polite">
        <h3>Nearby hospitals <span>{hospitals.length}</span></h3>
        {!hospitals.length && <p>{loading ? "Loading live results…" : "Search a location or use GPS to show mapped hospitals."}</p>}
        {hospitals.map((hospital) => <article key={hospital.id}>
          <h4>{hospital.name}</h4><p>{hospital.address}</p><p>{hospital.distance.toFixed(2)} km away</p>
          {hospital.phone && <a href={`tel:${hospital.phone}`}>{hospital.phone}</a>}
          <a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hospital.name}, ${hospital.lat}, ${hospital.lon}`)}`}>Open in Maps</a>
          {hospital.website && <a target="_blank" rel="noopener noreferrer" href={/^https?:\/\//i.test(hospital.website) ? hospital.website : `https://${hospital.website}`}>Official website</a>}
        </article>)}
      </div>
    </div>
    <p className="hospital-map-disclaimer">Hospital information comes from OpenStreetMap and may be incomplete or outdated. Confirm details before visiting.</p>
  </section>;
}
