import { useState } from "react";
import { Droplets } from "lucide-react";
import member4BloodBanks from "../../../../Member 4/blood-bank/src/bloodBanks.js";
import "./BloodSupport.css";

const districts = [...new Set(member4BloodBanks.map((bank) => bank.district))].sort((a, b) => a.localeCompare(b));

function BloodSupport() {
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [results, setResults] = useState(null);

  function handleSearch(event) {
    event.preventDefault();
    setResults(
      member4BloodBanks.filter((bank) => bank.district.toLowerCase() === selectedDistrict.toLowerCase())
    );
  }

  return (
    <main className="blood-page">
      <header className="blood-header">
        <div>
          <div className="blood-eyebrow"><Droplets size={14} />BLOOD SUPPORT</div>
          <h1>Blood Bank Directory</h1>
        </div>
        <div className="blood-header-icon"><Droplets size={38} /></div>
      </header>

      <form className="blood-search-card" onSubmit={handleSearch}>
        <label className="blood-form-group" htmlFor="blood-district">
          <span>District</span>
          <select id="blood-district" value={selectedDistrict} onChange={(event) => setSelectedDistrict(event.target.value)}>
            <option value="">Select district</option>
            {districts.map((district) => <option key={district} value={district}>{district}</option>)}
          </select>
        </label>

        <label className="blood-form-group" htmlFor="blood-state">
          <span>State</span>
          <select id="blood-state" disabled value="Chhattisgarh">
            <option value="Chhattisgarh">Chhattisgarh</option>
          </select>
        </label>

        <button className="blood-directory-search-button" type="submit">Search</button>
      </form>

      {results !== null && (
        <section className="blood-search-results" aria-live="polite">
          {results.length === 0 ? (
            <p className="blood-no-match">No matching records found.</p>
          ) : (
            <ul className="blood-record-list">
              {results.map((bank) => (
                <li key={bank.id}>
                  <strong>{bank.name}</strong>
                  <span>{bank.address}, {bank.district}, Chhattisgarh</span>
                  <span>{bank.phone == null || bank.phone === "" ? "Contact number unavailable" : String(bank.phone)}</span>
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
