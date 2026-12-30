import { useState } from "react";
import { Droplets } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import member4BloodBanks from "../../../../Member 4/blood-bank/src/bloodBanks.js";
import "./BloodSupport.css";

const districts = [
  ...new Set(member4BloodBanks.map((bank) => bank.district)),
].sort((a, b) => a.localeCompare(b));

const COPY = {
  en: {
    eyebrow: "BLOOD SUPPORT",
    title: "Blood Bank Directory",
    district: "District",
    selectDistrict: "Select district",
    state: "State",
    search: "Search",
    noMatch: "No matching records found.",
    noContact: "Contact number unavailable",
  },

  hi: {
    eyebrow: "रक्त सहायता",
    title: "ब्लड बैंक निर्देशिका",
    district: "जिला",
    selectDistrict: "जिला चुनें",
    state: "राज्य",
    search: "खोजें",
    noMatch: "कोई संबंधित रिकॉर्ड नहीं मिला।",
    noContact: "संपर्क नंबर उपलब्ध नहीं है",
  },

  hinglish: {
    eyebrow: "BLOOD SUPPORT",
    title: "Blood Bank Directory",
    district: "District",
    selectDistrict: "District select karein",
    state: "State",
    search: "Search karein",
    noMatch: "Koi matching record nahi mila.",
    noContact: "Contact number available nahi hai",
  },
};

function BloodSupport() {
  const { language } = useLanguage();
  const t = COPY[language] || COPY.en;

  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [results, setResults] = useState(null);

  function handleSearch(event) {
    event.preventDefault();

    setResults(
      member4BloodBanks.filter(
        (bank) =>
          bank.district.toLowerCase() === selectedDistrict.toLowerCase()
      )
    );
  }

  return (
    <main className="blood-page">
      <header className="blood-header">
        <div>
          <div className="blood-eyebrow">
            <Droplets size={14} />
            {t.eyebrow}
          </div>

          <h1>{t.title}</h1>
        </div>

        <div className="blood-header-icon">
          <Droplets size={38} />
        </div>
      </header>

      <form className="blood-search-card" onSubmit={handleSearch}>
        <label className="blood-form-group" htmlFor="blood-district">
          <span>{t.district}</span>

          <select
            id="blood-district"
            value={selectedDistrict}
            onChange={(event) => setSelectedDistrict(event.target.value)}
          >
            <option value="">{t.selectDistrict}</option>

            {districts.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </label>

        <label className="blood-form-group" htmlFor="blood-state">
          <span>{t.state}</span>

          <select id="blood-state" disabled value="Chhattisgarh">
            <option value="Chhattisgarh">Chhattisgarh</option>
          </select>
        </label>

        <button
          className="blood-directory-search-button"
          type="submit"
        >
          {t.search}
        </button>
      </form>

      {results !== null && (
        <section className="blood-search-results" aria-live="polite">
          {results.length === 0 ? (
            <p className="blood-no-match">{t.noMatch}</p>
          ) : (
            <ul className="blood-record-list">
              {results.map((bank) => (
                <li key={bank.id}>
                  <strong>{bank.name}</strong>

                  <span>
                    {bank.address}, {bank.district}, Chhattisgarh
                  </span>

                  <span>
                    {bank.phone == null || bank.phone === ""
                      ? t.noContact
                      : String(bank.phone)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}

export default BloodSupport;
