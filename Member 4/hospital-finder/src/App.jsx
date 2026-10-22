
import { useState, useEffect } from "react";

import {

  MapContainer,

  TileLayer,

  Marker,

  Popup,

  useMap,

} from "react-leaflet";

import L from "leaflet";

import "leaflet/dist/leaflet.css";

import "./App.css";
import { geocodePlace, searchHospitals as fetchNearbyHospitals } from "./hospitalSearch.js";

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({

  iconRetinaUrl:

    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",

  iconUrl:

    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",

  shadowUrl:

    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",

});

function MapUpdater({ position }) {

  const map = useMap();

  useEffect(() => {

    if (position) map.setView(position, 14);

  }, [position, map]);

  return null;

}

export default function HospitalFinder() {

  const [position, setPosition] = useState(null);

  const [hospitals, setHospitals] = useState([]);

  const [manualLocation, setManualLocation] = useState("");

  const [locationLabel, setLocationLabel] = useState("");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  // Search hospitals within 10 km, using the shared Member 4 search logic.
  async function searchHospitals(lat, lon, label) {
    setPosition([lat, lon]);
    setLocationLabel(label);
    setHospitals([]);
    setLoading(true);
    setError("");
    try {
      const nearby = await fetchNearbyHospitals(lat, lon);
      setHospitals(nearby);
      if (nearby.length === 0) setError("No mapped hospitals found within 10 km. Try another location.");
    } catch (err) {
      setError(err.message || "Unable to load hospitals.");
    } finally {
      setLoading(false);
    }
  }

  // Use current GPS location

  function findByLiveLocation() {

    if (!navigator.geolocation) {

      setError("Your browser does not support location services.");

      return;

    }

    setLoading(true);

    setError("");

    navigator.geolocation.getCurrentPosition(

      (result) => {

        searchHospitals(

          result.coords.latitude,

          result.coords.longitude,

          "Current GPS location"

        );

      },

      (err) => {

        setLoading(false);

        if (err.code === 1) {

          setError("Location permission denied. Use manual search instead.");

        } else if (err.code === 3) {

          setError("Location request timed out. Please try again.");

        } else {

          setError("Unable to get your location. Try manual search.");

        }

      },

      { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 }

    );

  }

  // Search a manually entered place

  async function findByManualLocation(event) {

    event.preventDefault();

    const place = manualLocation.trim();

    if (!place) {

      setError("Enter a city, area, landmark or PIN code.");

      return;

    }

    setLoading(true);

    setError("");

    setHospitals([]);

    setPosition(null);

    setLocationLabel("");

    try {

      const found = await geocodePlace(place);

      await searchHospitals(

        Number(found.lat),

        Number(found.lon),

        found.display_name || place

      );

    } catch (err) {

      setError(err.message || "Unable to search this location.");

      setLoading(false);

    }

  }

  return (

    <div className="app">

      <header className="header">

        <div>

          <div className="logo">🏥 Hospital Finder</div>

          <h1>Nearby Hospital Finder</h1>

          <p>Find hospitals using GPS or enter a location manually.</p>

          <form className="manual-search" onSubmit={findByManualLocation}>

            <input

              value={manualLocation}

              onChange={(e) => setManualLocation(e.target.value)}

              placeholder="Enter city, area, landmark or PIN code"

              disabled={loading}

            />

            <button type="submit" disabled={loading}>

              {loading ? "Searching..." : "Search"}

            </button>

          </form>

          {locationLabel && (

            <div className="location-label">

              Selected location: {locationLabel}

            </div>

          )}

        </div>

        <button

          className="location-button"

          onClick={findByLiveLocation}

          disabled={loading}

        >

          {loading ? "Finding Hospitals..." : "📍 Use My Current Location"}

        </button>

      </header>

      {error && <div className="error-box">⚠️ {error}</div>}

      <main className="content">

        <section className="map-section">

          <MapContainer

            center={[20.5937, 78.9629]}

            zoom={5}

            className="map"

          >

            <TileLayer

              attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"

            />

            {position && <MapUpdater position={position} />}

            {position && (

              <Marker position={position}>

                <Popup>{locationLabel}</Popup>

              </Marker>

            )}

            {hospitals.map((h) => (

              <Marker key={h.id} position={[h.lat, h.lon]}>

                <Popup>

                  <strong>{h.name}</strong>

                  <br />

                  {h.distance.toFixed(2)} km away

                </Popup>

              </Marker>

            ))}

          </MapContainer>

        </section>

        <section className="hospital-section">

          <div className="section-heading">

            <h2>Nearby Hospitals</h2>

            <span>{hospitals.length} found</span>

          </div>

          {loading && <p>Searching for hospitals. Please wait...</p>}

          {!loading && hospitals.length === 0 && (

            <div className="empty-state">

              <div className="empty-icon">🏥</div>

              <h3>No hospitals to display</h3>

              <p>Search by location or use your current GPS location.</p>

            </div>

          )}

          <div className="hospital-list">

            {hospitals.map((h) => (

              <article className="hospital-card" key={h.id}>

                <div className="hospital-icon">🏥</div>

                <div className="hospital-info">

                  <h3>{h.name}</h3>

                  <p>📍 {h.address}</p>

                  <p>📏 <strong>{h.distance.toFixed(2)} km</strong> away</p>

                  <p>

                    📞{" "}

                    {h.phone ? <a href={`tel:${h.phone}`}>{h.phone}</a> : "Phone number unavailable"}

                  </p>

                  <div className="hospital-actions">

                    <a

                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(

                        `${h.name}, ${h.lat}, ${h.lon}`

                      )}`}

                      target="_blank"

                      rel="noopener noreferrer"

                    >

                      🧭 Open in Maps

                    </a>

                    {h.website && (

                      <a

                        href={

                          /^https?:\/\//i.test(h.website)

                            ? h.website

                            : `https://${h.website}`

                        }

                        target="_blank"

                        rel="noopener noreferrer"

                      >

                        🌐 Official Website

                      </a>

                    )}

                  </div>

                </div>

              </article>

            ))}

          </div>

        </section>

      </main>

      <footer>

        <p>

          Hospital information comes from OpenStreetMap. Details may be

          incomplete or outdated. Verify hospital information before visiting.

        </p>

      </footer>

    </div>

  );

}

