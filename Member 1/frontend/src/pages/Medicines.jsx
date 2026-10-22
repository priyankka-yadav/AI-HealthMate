import { useState } from "react";
import {
  Pill,
  Search,
  Clock3,
  Bell,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  ShieldCheck,
  X,
  ImagePlus,
  Loader2,
} from "lucide-react";

import { searchMedicines } from "../services/medicineAssistantApi.js";
import "./Medicines.css";

function Medicines() {
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [medicines, setMedicines] = useState([]);
  const [medicineQuery, setMedicineQuery] = useState("");
  const [medicineMatches, setMedicineMatches] = useState([]);
  const [medicineMatchCount, setMedicineMatchCount] = useState(0);
  const [selectedMedicineInfo, setSelectedMedicineInfo] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [lookupDone, setLookupDone] = useState(false);

  const [form, setForm] = useState({
    name: "",
    dosage: "",
    frequency: "Once a day",
    time: "",
    duration: "",
    notes: "",
    photo: "",
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, photo: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const addMedicine = (e) => {
    e.preventDefault();

    if (!form.name || !form.dosage || !form.time) {
      return;
    }

    const newMedicine = {
      id: Date.now(),
      ...form,
      status: "Active",
    };

    setMedicines((prev) => [...prev, newMedicine]);

    setForm({
      name: "",
      dosage: "",
      frequency: "Once a day",
      time: "",
      duration: "",
      notes: "",
      photo: "",
    });

    setShowAdd(false);
  };

  const deleteMedicine = (id) => {
    setMedicines((prev) =>
      prev.filter((medicine) => medicine.id !== id)
    );
  };

  const handleMedicineLookup = async (event) => {
    event.preventDefault();
    const query = medicineQuery.trim();
    if (!query) {
      setLookupError("Enter a medicine name to search.");
      setMedicineMatches([]);
      setSelectedMedicineInfo(null);
      setLookupDone(false);
      return;
    }

    setLookupLoading(true);
    setLookupError("");
    setMedicineMatches([]);
    setMedicineMatchCount(0);
    setSelectedMedicineInfo(null);
    setLookupDone(false);
    try {
      const response = await searchMedicines(query);
      setMedicineMatches(response.results);
      setMedicineMatchCount(response.count);
      setSelectedMedicineInfo(response.results.length === 1 ? response.results[0] : null);
      setLookupDone(true);
    } catch (error) {
      setLookupError(error.message || "Medicine information could not be loaded.");
    } finally {
      setLookupLoading(false);
    }
  };

  const unavailable = "Not provided in this medicine entry.";

  const filteredMedicines = medicines.filter((medicine) =>
    medicine.name
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="medicines-page">

      {/* ================= HEADER ================= */}

      <section className="medicines-header">

        <div>
          <div className="medicines-eyebrow">
            <Pill size={14} />
            MEDICATION MANAGEMENT
          </div>

          <h1>
            Medicine <span>Assistant</span>
          </h1>

          <p>
            Look up general medicine information and manage schedule entries you add during this session.
          </p>
        </div>

        <div className="medicine-header-icon">
          <Pill size={36} />
        </div>

      </section>

      <section className="medicine-lookup-card" aria-labelledby="medicine-lookup-title">
        <div className="medicine-lookup-heading">
          <div>
            <span className="medicine-small-label">MEDICINE INFORMATION</span>
            <h2 id="medicine-lookup-title">Search the medicine guide</h2>
            <p>Search Member 4’s local medicine dataset for general uses, side effects, precautions, and interaction information.</p>
          </div>
          <Pill size={24} />
        </div>
        <form className="medicine-lookup-form" onSubmit={handleMedicineLookup}>
          <div className="medicine-search">
            <Search size={17} />
            <input
              type="search"
              value={medicineQuery}
              onChange={(event) => setMedicineQuery(event.target.value)}
              placeholder="Enter a medicine name..."
              aria-label="Search medicine information"
              maxLength={100}
              disabled={lookupLoading}
            />
          </div>
          <button className="add-medicine-btn" type="submit" disabled={lookupLoading}>
            {lookupLoading ? <Loader2 size={16} className="medicine-spin" /> : <Search size={16} />}
            {lookupLoading ? "Searching..." : "Search guide"}
          </button>
        </form>

        {lookupError && <div className="medicine-lookup-error" role="alert"><AlertCircle size={17} />{lookupError}</div>}
        {lookupDone && medicineMatches.length === 0 && (
          <div className="medicine-lookup-empty" role="status">
            <Pill size={22} />
            <span>No medicine in the project dataset matched “{medicineQuery.trim()}”. Check the spelling or try another name.</span>
          </div>
        )}
        {medicineMatches.length > 0 && (
          <div className="medicine-lookup-results">
            <div className="medicine-match-list" aria-label="Medicine matches">
              <span className="medicine-small-label">
                {medicineMatchCount > medicineMatches.length
                  ? `Showing ${medicineMatches.length} of ${medicineMatchCount} matches`
                  : `${medicineMatchCount} match${medicineMatchCount === 1 ? "" : "es"}`}
              </span>
              {medicineMatches.map((item) => (
                <button
                  type="button"
                  className={selectedMedicineInfo?.name === item.name ? "medicine-match active" : "medicine-match"}
                  key={item.name}
                  onClick={() => setSelectedMedicineInfo(item)}
                >
                  <strong>{item.name}</strong><span>{item.category || "Category not provided"}</span>
                </button>
              ))}
            </div>

            {selectedMedicineInfo && (
              <article className="medicine-info-result" aria-live="polite">
                <div className="medicine-info-result-heading">
                  <div><span className="medicine-small-label">DATASET ENTRY</span><h3>{selectedMedicineInfo.name}</h3></div>
                  <span>{selectedMedicineInfo.category || "Category not provided"}</span>
                </div>
                <div className="medicine-info-columns">
                  <section><h4>Common uses</h4>{Array.isArray(selectedMedicineInfo.uses) && selectedMedicineInfo.uses.length ? <ul>{selectedMedicineInfo.uses.map((item) => <li key={item}>{item}</li>)}</ul> : <p>{unavailable}</p>}</section>
                  <section><h4>Side effects listed</h4>{Array.isArray(selectedMedicineInfo.sideEffects) && selectedMedicineInfo.sideEffects.length ? <ul>{selectedMedicineInfo.sideEffects.map((item) => <li key={item}>{item}</li>)}</ul> : <p>{unavailable}</p>}</section>
                  <section><h4>Precautions listed</h4><p>{selectedMedicineInfo.precautions || unavailable}</p></section>
                  <section><h4>Interactions listed</h4>{Array.isArray(selectedMedicineInfo.interactions) && selectedMedicineInfo.interactions.length ? <ul>{selectedMedicineInfo.interactions.map((item) => <li key={item}>{item}</li>)}</ul> : <p>{unavailable}</p>}</section>
                  <section><h4>Administration information</h4><p>{selectedMedicineInfo.administration || unavailable}</p></section>
                  <section><h4>When to seek help</h4><p>{selectedMedicineInfo.whenToSeekHelp || unavailable}</p></section>
                  <section><h4>Prescription information</h4><p>{selectedMedicineInfo.prescription || unavailable}</p></section>
                  <section><h4>Source note</h4><p>{selectedMedicineInfo.source || unavailable}</p></section>
                </div>
              </article>
            )}
          </div>
        )}
        <p className="medicine-lookup-disclaimer">General educational information from the project dataset only. It cannot establish whether a medicine is safe for you or replace advice from a qualified healthcare professional. Do not start, stop, or change a prescribed medicine based on this page.</p>
      </section>


      {/* ================= QUICK STATS ================= */}

      <section className="medicine-stats">

        <div className="medicine-stat-card">
          <div className="medicine-stat-icon">
            <Pill size={20} />
          </div>

          <div>
            <span>Active Medicines</span>
            <strong>{medicines.filter((medicine) => medicine.status === "Active").length}</strong>
          </div>
        </div>


        <div className="medicine-stat-card">
          <div className="medicine-stat-icon">
            <Clock3 size={20} />
          </div>

          <div>
            <span>Schedule Entries</span>
            <strong>{medicines.length}</strong>
          </div>
        </div>


        <div className="medicine-stat-card">
          <div className="medicine-stat-icon">
            <Bell size={20} />
          </div>

          <div>
            <span>Automated Reminders</span>
            <strong>No</strong>
          </div>
        </div>


        <div className="medicine-stat-card">
          <div className="medicine-stat-icon">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <span>Adherence Tracking</span>
            <strong>Unavailable</strong>
          </div>
        </div>

      </section>


      {/* ================= MAIN ================= */}

      <div className="medicine-layout">


        {/* LEFT */}

        <main className="medicine-main">

          <div className="medicine-list-card">

            <div className="medicine-list-header">

              <div>
                <span className="medicine-small-label">
                  YOUR MEDICATIONS
                </span>

                <h2>
                  Medicine Schedule
                </h2>
              </div>

              <button
                className="add-medicine-btn"
                onClick={() => setShowAdd(true)}
              >
                <Plus size={17} />
                Add Medicine
              </button>

            </div>


            {/* SEARCH */}

            <div className="medicine-search">

              <Search size={17} />

              <input
                type="text"
                placeholder="Search medicine..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />

            </div>


            {/* MEDICINES */}

            <div className="medicine-list">

              {filteredMedicines.length === 0 ? (

                <div className="empty-medicines">

                  <Pill size={35} />

                  <h3>
                    No medicines found
                  </h3>

                  <p>
                    Add a medicine to start managing
                    your medication schedule.
                  </p>

                </div>

              ) : (

                filteredMedicines.map((medicine) => (

                  <div
                    className="medicine-item"
                    key={medicine.id}
                  >

                    {medicine.photo ? (
                      <img
                        className="medicine-item-photo"
                        src={medicine.photo}
                        alt={`${medicine.name} medicine`}
                      />
                    ) : (
                      <div className="medicine-item-icon">
                        <Pill size={21} />
                      </div>
                    )}


                    <div className="medicine-info">

                      <div className="medicine-name-row">

                        <h3>
                          {medicine.name}
                        </h3>

                        <span className="active-badge">
                          {medicine.status}
                        </span>

                      </div>

                      <p>
                        {medicine.dosage}
                      </p>
                      {medicine.notes && (
                        <p className="medicine-notes">{medicine.notes}</p>
                      )}

                      <div className="medicine-details">

                        <span>
                          <Clock3 size={13} />
                          {medicine.frequency}
                        </span>

                        <span>
                          <Bell size={13} />
                          {medicine.time}
                        </span>

                        {medicine.duration && (
                          <span>
                            <CalendarDays size={13} />
                            {medicine.duration}
                          </span>
                        )}

                      </div>

                    </div>


                    <button
                      className="delete-medicine"
                      onClick={() =>
                        deleteMedicine(medicine.id)
                      }
                      title="Delete medicine"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                ))

              )}

            </div>

          </div>

        </main>


        {/* RIGHT */}

        <aside className="medicine-side">


          {/* TODAY */}

          <div className="today-card">

            <div className="today-title">

              <div className="today-icon">
                <CalendarDays size={18} />
              </div>

              <div>
                <span>
                  TODAY
                </span>

                <h3>
                  Medication Plan
                </h3>
              </div>

            </div>


            {medicines.length ? medicines.map((medicine) => (
              <div className="today-dose" key={medicine.id}>
                <div className="dose-time">{medicine.time}</div>
                <div className="dose-line"><strong>{medicine.name}</strong><span>{medicine.dosage}</span></div>
                <CheckCircle2 size={18} className="dose-check" />
              </div>
            )) : <p className="medicine-plan-empty">No schedule entries added in this session.</p>}

          </div>


          {/* REMINDER */}

          <div className="reminder-card">

            <div className="reminder-icon">
              <Bell size={20} />
            </div>

            <div>

              <strong>
                Medication reminders
              </strong>

              <p>This page does not send notifications. Use a reminder tool approved by your healthcare professional.</p>

            </div>

            <div className="reminder-status">
              OFF
            </div>

          </div>


          {/* SAFETY */}

          <div className="medicine-safety">

            <div className="safety-icon">
              <ShieldCheck size={19} />
            </div>

            <div>

              <strong>
                Medication Safety
              </strong>

              <p>
                Always follow the dosage and
                instructions provided by your
                healthcare professional.
              </p>

            </div>

          </div>


          {/* WARNING */}

          <div className="medicine-warning">

            <AlertCircle size={18} />

            <p>
              Do not change or stop prescribed
              medicines without consulting your
              healthcare professional.
            </p>

          </div>

        </aside>

      </div>


      {/* ================= MODAL ================= */}

      {showAdd && (

        <div
          className="medicine-modal-overlay"
          onClick={() => setShowAdd(false)}
        >

          <div
            className="medicine-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="modal-header">

              <div>

                <span>
                  MEDICATION
                </span>

                <h2>
                  Add Medicine
                </h2>

              </div>

              <button
                onClick={() =>
                  setShowAdd(false)
                }
              >
                <X size={19} />
              </button>

            </div>


            <form onSubmit={addMedicine}>

              <div className="modal-field">

                <label>
                  Medicine Name
                </label>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Paracetamol / दवा का नाम"
                />
                <small className="medicine-language-hint">
                  Medicine name and notes Hindi, Hinglish, ya English mein likh sakte hain.
                </small>

              </div>


              <div className="modal-field">

                <label>
                  Dosage
                </label>

                <input
                  name="dosage"
                  value={form.dosage}
                  onChange={handleChange}
                  placeholder="e.g. 500 mg"
                />

              </div>


              <div className="modal-field">
                <label htmlFor="medicine-notes">Medicine details / notes</label>
                <textarea
                  id="medicine-notes"
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Hindi, Hinglish, or English mein instructions ya notes likhein"
                  rows="3"
                />
              </div>

              <div className="modal-field">
                <label htmlFor="medicine-photo">Medicine photo (optional)</label>
                <div className="medicine-photo-picker">
                  <input
                    id="medicine-photo"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoChange}
                  />
                  <label htmlFor="medicine-photo" className="medicine-photo-button">
                    <ImagePlus size={17} />
                    {form.photo ? "Change photo" : "Add a photo"}
                  </label>
                  {form.photo && (
                    <img className="medicine-photo-preview" src={form.photo} alt="Medicine preview" />
                  )}
                </div>
              </div>

              <div className="modal-two">

                <div className="modal-field">

                  <label>
                    Frequency
                  </label>

                  <select
                    name="frequency"
                    value={form.frequency}
                    onChange={handleChange}
                  >

                    <option>
                      Once a day
                    </option>

                    <option>
                      Twice a day
                    </option>

                    <option>
                      Three times a day
                    </option>

                    <option>
                      As needed
                    </option>

                  </select>

                </div>


                <div className="modal-field">

                  <label>
                    Time
                  </label>

                  <input
                    type="time"
                    name="time"
                    value={form.time}
                    onChange={handleChange}
                  />

                </div>

              </div>


              <div className="modal-field">

                <label>
                  Duration
                </label>

                <input
                  name="duration"
                  value={form.duration}
                  onChange={handleChange}
                  placeholder="e.g. 7 days"
                />

              </div>


              <button
                type="submit"
                className="save-medicine-btn"
              >
                <Plus size={18} />
                Save Medicine
              </button>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default Medicines;
