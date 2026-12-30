import React, { useMemo, useState } from "react";
import {
  Search,
  MapPin,
  Hospital,
  Pill,
  FlaskConical,
  Ambulance,
  Stethoscope,
  Clock3,
  Phone,
  Navigation,
  HeartPulse,
  X,
} from "lucide-react";

import { useLanguage } from "../i18n/LanguageContext.jsx";
import { getCurrentCoordinates, getNearbyCarePlaces } from "../services/liveLocations.js";
import HospitalMapFinder from "../components/HospitalMapFinder.jsx";
import "./HealthcareServices.css";

const COPY = {
  en: {
    eyebrow: "HEALTHCARE SERVICES",
    titleA: "Find Healthcare",
    titleB: "Near You",
    intro: "Find nearby hospitals, clinics, pharmacies and diagnostic labs using your current location.",
    useLocation: "Use My Location",
    finding: "Finding nearby services...",
    locationLoading: "Getting your location and loading fresh nearby listings...",
    loaded: (count) => `Loaded ${count} nearby listings from OpenStreetMap. Confirm hours and services directly with the provider.`,
    noResults: "No mapped healthcare services were found within 10 km of your location. Try again later or widen your search area.",
    all: "All",
    hospital: "Hospital",
    clinic: "Clinic",
    pharmacy: "Pharmacy",
    lab: "Diagnostic Lab",
    emergency: "EMERGENCY",
    hospitals: "HOSPITALS",
    medicines: "MEDICINES",
    tests: "TESTS",
    searchNearby: "Search nearby",
    nearbyServices: "NEARBY SERVICES",
    providers: "Healthcare Providers",
    servicesFound: (count) => `${count} services found`,
    searchPrompt: "Search your location to see results",
    noListings: "No live listings loaded yet",
    noMatching: "No healthcare services match this category",
    searchInstruction: "Use My Location to search current nearby healthcare listings. No sample locations are shown.",
    tryCategory: "Try another category.",
    mapListing: "MAP LISTING",
    viewDetails: "View Details",
    getDirections: "Get Directions",
    call: "Call",
    callEmergency: "Call emergency services",
    locationError: "Unable to get your location. Please check location permission and try again.",
  },

  hi: {
    eyebrow: "स्वास्थ्य सेवाएँ",
    titleA: "अपने पास",
    titleB: "स्वास्थ्य सेवाएँ खोजें",
    intro: "अपनी वर्तमान लोकेशन का उपयोग करके पास के अस्पताल, क्लिनिक, फार्मेसी और डायग्नोस्टिक लैब खोजें।",
    useLocation: "मेरी लोकेशन इस्तेमाल करें",
    finding: "आस-पास की सेवाएँ खोजी जा रही हैं...",
    locationLoading: "आपकी लोकेशन प्राप्त की जा रही है और आस-पास की सेवाएँ लोड हो रही हैं...",
    loaded: (count) => `OpenStreetMap से आस-पास की ${count} लिस्टिंग मिलीं। समय और सेवाओं की पुष्टि सीधे प्रदाता से करें।`,
    noResults: "आपकी लोकेशन से 10 km के अंदर कोई मैप की गई स्वास्थ्य सेवा नहीं मिली। बाद में फिर कोशिश करें या सर्च एरिया बढ़ाएँ।",
    all: "सभी",
    hospital: "अस्पताल",
    clinic: "क्लिनिक",
    pharmacy: "फार्मेसी",
    lab: "डायग्नोस्टिक लैब",
    emergency: "आपातकालीन सेवा",
    hospitals: "अस्पताल",
    medicines: "दवाइयाँ",
    tests: "जाँच",
    searchNearby: "आस-पास खोजें",
    nearbyServices: "आस-पास की सेवाएँ",
    providers: "स्वास्थ्य सेवा प्रदाता",
    servicesFound: (count) => `${count} सेवाएँ मिलीं`,
    searchPrompt: "परिणाम देखने के लिए अपनी लोकेशन खोजें",
    noListings: "अभी कोई लाइव लिस्टिंग लोड नहीं हुई है",
    noMatching: "इस श्रेणी में कोई स्वास्थ्य सेवा नहीं मिली",
    searchInstruction: "आस-पास की स्वास्थ्य सेवाएँ खोजने के लिए मेरी लोकेशन इस्तेमाल करें। कोई डेमो लोकेशन नहीं दिखाई जाती।",
    tryCategory: "कोई दूसरी श्रेणी चुनें।",
    mapListing: "मैप लिस्टिंग",
    viewDetails: "जानकारी देखें",
    getDirections: "रास्ता देखें",
    call: "कॉल करें",
    callEmergency: "आपातकालीन सेवा पर कॉल करें",
    locationError: "आपकी लोकेशन प्राप्त नहीं हो सकी। लोकेशन की अनुमति जाँचें और फिर कोशिश करें।",
  },

  hinglish: {
    eyebrow: "HEALTHCARE SERVICES",
    titleA: "Apne Paas",
    titleB: "Healthcare Dhoondein",
    intro: "Apni current location ka use karke nearby hospitals, clinics, pharmacies aur diagnostic labs dhoondein.",
    useLocation: "Meri Location Use Karein",
    finding: "Nearby services search ho rahi hain...",
    locationLoading: "Aapki location li ja rahi hai aur nearby listings load ho rahi hain...",
    loaded: (count) => `OpenStreetMap se ${count} nearby listings mili hain. Timings aur services provider se confirm karein.`,
    noResults: "Aapki location se 10 km ke andar koi mapped healthcare service nahi mili. Baad mein try karein ya search area badhayein.",
    all: "All",
    hospital: "Hospital",
    clinic: "Clinic",
    pharmacy: "Pharmacy",
    lab: "Diagnostic Lab",
    emergency: "EMERGENCY",
    hospitals: "HOSPITALS",
    medicines: "MEDICINES",
    tests: "TESTS",
    searchNearby: "Nearby search karein",
    nearbyServices: "NEARBY SERVICES",
    providers: "Healthcare Providers",
    servicesFound: (count) => `${count} services mili hain`,
    searchPrompt: "Results dekhne ke liye apni location search karein",
    noListings: "Abhi koi live listing load nahi hui hai",
    noMatching: "Is category mein koi healthcare service nahi mili",
    searchInstruction: "Nearby healthcare listings search karne ke liye Meri Location use karein. Koi sample location nahi dikhayi jaati.",
    tryCategory: "Koi doosri category try karein.",
    mapListing: "MAP LISTING",
    viewDetails: "Details Dekhein",
    getDirections: "Directions Lein",
    call: "Call Karein",
    callEmergency: "Emergency services ko call karein",
    locationError: "Aapki location nahi mil paayi. Location permission check karke dobara try karein.",
  },
};

function HealthcareServices() {
  const { language } = useLanguage();
  const t = COPY[language] || COPY.en;

  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedService, setSelectedService] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locationStatus, setLocationStatus] = useState("");

  const filters = [
    { value: "All", label: t.all },
    { value: "Hospital", label: t.hospital },
    { value: "Clinic", label: t.clinic },
    { value: "Pharmacy", label: t.pharmacy },
    { value: "Diagnostic Lab", label: t.lab },
  ];

  const filteredServices = useMemo(
    () =>
      services.filter(
        (service) =>
          activeFilter === "All" || service.type === activeFilter
      ),
    [services, activeFilter]
  );

  const loadNearbyServices = async () => {
    setLoading(true);
    setLocationStatus(t.locationLoading);

    try {
      const coordinates = await getCurrentCoordinates();
      const results = await getNearbyCarePlaces(coordinates);

      setServices(results);

      setLocationStatus(
        results.length
          ? t.loaded(results.length)
          : t.noResults
      );
    } catch (error) {
      setServices([]);
      setLocationStatus(error.message || t.locationError);
    } finally {
      setLoading(false);
    }
  };

  const handleDirections = (service) => {
    const query = `${service.latitude},${service.longitude}`;

    window.open(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const iconForService = (type) =>
    ({
      Hospital,
      Clinic: Stethoscope,
      Pharmacy: Pill,
      "Diagnostic Lab": FlaskConical,
      Doctor: Stethoscope,
      Healthcare: HeartPulse,
    }[type] || HeartPulse);

  const translatedType = (type) => {
    const types = {
      Hospital: t.hospital,
      Clinic: t.clinic,
      Pharmacy: t.pharmacy,
      "Diagnostic Lab": t.lab,
    };

    return types[type] || type;
  };

  const getServiceCount = (type) =>
    services.filter((service) => service.type === type).length;

  return (
    <div className="healthcare-page">

      {/* HEADER */}
      <section className="healthcare-header">
        <div>
          <div className="healthcare-eyebrow">
            <MapPin size={14} />
            {t.eyebrow}
          </div>

          <h1>
            {t.titleA} <span>{t.titleB}</span>
          </h1>

          <p>{t.intro}</p>
        </div>

        <div className="healthcare-header-icon">
          <HeartPulse size={35} />
        </div>
      </section>

      {/* LOCATION SEARCH */}
      <section className="search-card">
        <button
          className="location-button"
          type="button"
          onClick={loadNearbyServices}
          disabled={loading}
        >
          <MapPin size={17} />
          {loading ? t.finding : t.useLocation}
        </button>
      </section>

      {locationStatus && (
        <div className="live-location-status" role="status">
          {locationStatus}
          {services.length > 0 && (
            <span>
              {" "}Source: OpenStreetMap live query.
            </span>
          )}
        </div>
      )}

      {/* FILTERS */}
      <section className="healthcare-filters">
        {filters.map((filter) => (
          <button
            key={filter.value}
            className={
              activeFilter === filter.value
                ? "filter-button active"
                : "filter-button"
            }
            onClick={() => setActiveFilter(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </section>

      {/* QUICK SERVICES */}
      <section className="quick-services">

        <div className="quick-service emergency-quick">
          <div>
            <Ambulance size={22} />
          </div>

          <section>
            <span>{t.emergency}</span>
            <strong>112</strong>
          </section>

          <a href="tel:112" aria-label={t.callEmergency}>
            <Phone size={17} />
          </a>
        </div>

        <div className="quick-service">
          <div>
            <Hospital size={22} />
          </div>

          <section>
            <span>{t.hospitals}</span>
            <strong>
              {locationStatus ? getServiceCount("Hospital") : t.searchNearby}
            </strong>
          </section>
        </div>

        <div className="quick-service">
          <div>
            <Pill size={22} />
          </div>

          <section>
            <span>{t.medicines}</span>
            <strong>
              {locationStatus ? getServiceCount("Pharmacy") : t.searchNearby}
            </strong>
          </section>
        </div>

        <div className="quick-service">
          <div>
            <FlaskConical size={22} />
          </div>

          <section>
            <span>{t.tests}</span>
            <strong>
              {locationStatus ? getServiceCount("Diagnostic Lab") : t.searchNearby}
            </strong>
          </section>
        </div>

      </section>

      <HospitalMapFinder />

      {/* RESULTS */}
      <section className="services-section">
        <div className="services-title">
          <div>
            <span>{t.nearbyServices}</span>
            <h2>{t.providers}</h2>
          </div>

          <p>
            {locationStatus
              ? t.servicesFound(filteredServices.length)
              : t.searchPrompt}
          </p>
        </div>

        {filteredServices.length === 0 ? (
          <div className="empty-services">
            <Search size={32} />

            <h3>
              {services.length === 0
                ? t.noListings
                : t.noMatching}
            </h3>

            <p>
              {services.length === 0
                ? t.searchInstruction
                : t.tryCategory}
            </p>
          </div>
        ) : (
          <div className="services-grid">
            {filteredServices.map((service) => {
              const Icon = iconForService(service.type);

              return (
                <article
                  className="service-card"
                  key={service.id}
                >
                  <div className="service-card-top">
                    <div className="service-icon">
                      <Icon size={23} />
                    </div>

                    <span className="live-source-badge">
                      {t.mapListing}
                    </span>
                  </div>

                  <div className="service-type">
                    {translatedType(service.type)}
                  </div>

                  <h3>{service.name}</h3>

                  <p className="service-description">
                    {service.description}
                  </p>

                  <div className="service-details">
                    <div>
                      <MapPin size={14} />
                      <span>{service.location}</span>
                    </div>

                    <div>
                      <Navigation size={14} />
                      <span>{service.distance}</span>
                    </div>

                    <div>
                      <Clock3 size={14} />
                      <span>{service.open}</span>
                    </div>
                  </div>

                  <div className="service-actions">
                    <button
                      className="details-button"
                      onClick={() => setSelectedService(service)}
                    >
                      {t.viewDetails}
                    </button>

                    <button
                      className="direction-button"
                      onClick={() => handleDirections(service)}
                      aria-label={t.getDirections}
                    >
                      <Navigation size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL */}
      {selectedService && (
        <div
          className="service-modal-overlay"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="service-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedService(null)}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="modal-icon">
              {React.createElement(
                iconForService(selectedService.type),
                { size: 28 }
              )}
            </div>

            <span className="modal-type">
              {translatedType(selectedService.type)}
            </span>

            <h2>{selectedService.name}</h2>

            <p>{selectedService.description}</p>

            <div className="modal-details">
              <div>
                <MapPin size={17} />
                {selectedService.location}
              </div>

              <div>
                <Navigation size={17} />
                {selectedService.distance}
              </div>

              <div>
                <Clock3 size={17} />
                {selectedService.open}
              </div>

              {selectedService.phone && (
                <div>
                  <Phone size={17} />
                  {selectedService.phone}
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button
                onClick={() => handleDirections(selectedService)}
              >
                <Navigation size={16} />
                {t.getDirections}
              </button>

              {selectedService.phone && (
                <a href={`tel:${selectedService.phone}`}>
                  <Phone size={16} />
                  {t.call}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default HealthcareServices;
