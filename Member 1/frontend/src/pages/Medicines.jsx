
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

import { useLanguage } from "../i18n/LanguageContext.jsx";
import { searchMedicines } from "../services/medicineAssistantApi.js";
import "./Medicines.css";

const translations = {
  en: {
    eyebrow: "MEDICATION MANAGEMENT",
    title: "Medicine",
    titleHighlight: "Assistant",
    description: "Look up general medicine information and manage schedule entries you add during this session.",
    medicineInfo: "MEDICINE INFORMATION",
    searchGuide: "Search the medicine guide",
    datasetDescription: "Search Member 4's local medicine dataset for general uses, side effects, precautions, and interaction information.",
    medicinePlaceholder: "Enter a medicine name...",
    searchLabel: "Search medicine information",
    searching: "Searching...",
    searchGuideButton: "Search guide",
    enterMedicine: "Enter a medicine name to search.",
    loadError: "Medicine information could not be loaded.",
    noMatch: "No medicine in the project dataset matched",
    checkSpelling: "Check the spelling or try another name.",
    showing: "Showing",
    of: "of",
    matches: "matches",
    match: "match",
    categoryMissing: "Category not provided",
    datasetEntry: "DATASET ENTRY",
    uses: "Common uses",
    sideEffects: "Side effects listed",
    precautions: "Precautions listed",
    interactions: "Interactions listed",
    administration: "Administration information",
    seekHelp: "When to seek help",
    prescription: "Prescription information",
    source: "Source note",
    unavailable: "Not provided in this medicine entry.",
    lookupDisclaimer: "General educational information from the project dataset only. It cannot establish whether a medicine is safe for you or replace advice from a qualified healthcare professional. Do not start, stop, or change a prescribed medicine based on this page.",
    activeMedicines: "Active Medicines",
    scheduleEntries: "Schedule Entries",
    automatedReminders: "Automated Reminders",
    adherence: "Adherence Tracking",
    no: "No",
    unavailableStatus: "Unavailable",
    yourMedicines: "YOUR MEDICATIONS",
    schedule: "Medicine Schedule",
    addMedicine: "Add Medicine",
    searchMedicine: "Search medicine...",
    noMedicines: "No medicines found",
    noMedicinesDescription: "Add a medicine to start managing your medication schedule.",
    active: "Active",
    delete: "Delete medicine",
    today: "TODAY",
    medicationPlan: "Medication Plan",
    noSchedule: "No schedule entries added in this session.",
    reminders: "Medication reminders",
    reminderDescription: "This page does not send notifications. Use a reminder tool approved by your healthcare professional.",
    off: "OFF",
    safety: "Medication Safety",
    safetyDescription: "Always follow the dosage and instructions provided by your healthcare professional.",
    warning: "Do not change or stop prescribed medicines without consulting your healthcare professional.",
    medication: "MEDICATION",
    addTitle: "Add Medicine",
    close: "Close",
    medicineName: "Medicine Name",
    medicinePlaceholder2: "e.g. Paracetamol / medicine name",
    medicineLanguageHint: "You can enter medicine names and notes in Hindi, Hinglish, or English.",
    dosage: "Dosage",
    dosagePlaceholder: "e.g. 500 mg",
    frequency: "Frequency",
    once: "Once a day",
    twice: "Twice a day",
    threeTimes: "Three times a day",
    asNeeded: "As needed",
    time: "Time",
    duration: "Duration",
    durationPlaceholder: "e.g. 7 days",
    photo: "Medicine photo (optional)",
    changePhoto: "Change photo",
    addPhoto: "Add a photo",
    photoPreview: "Medicine preview",
    save: "Save Medicine",
  },

  hi: {
    eyebrow: "दवाइयों का प्रबंधन",
    title: "मेडिसिन",
    titleHighlight: "असिस्टेंट",
    description: "दवाइयों की सामान्य जानकारी खोजें और इस सेशन में जोड़े गए दवाइयों के शेड्यूल को मैनेज करें।",
    medicineInfo: "दवाइयों की जानकारी",
    searchGuide: "दवा की जानकारी खोजें",
    datasetDescription: "Member 4 के लोकल मेडिसिन डेटासेट में दवाइयों के उपयोग, साइड इफेक्ट्स, सावधानियां और इंटरैक्शन की जानकारी खोजें।",
    medicinePlaceholder: "दवा का नाम दर्ज करें...",
    searchLabel: "दवा की जानकारी खोजें",
    searching: "खोज रहे हैं...",
    searchGuideButton: "जानकारी खोजें",
    enterMedicine: "खोजने के लिए दवा का नाम दर्ज करें।",
    loadError: "दवा की जानकारी लोड नहीं हो सकी।",
    noMatch: "प्रोजेक्ट डेटासेट में इस नाम की कोई दवा नहीं मिली",
    checkSpelling: "नाम की स्पेलिंग जांचें या दूसरी दवा खोजें।",
    showing: "दिखाए जा रहे हैं",
    of: "में से",
    matches: "परिणाम",
    match: "परिणाम",
    categoryMissing: "कैटेगरी उपलब्ध नहीं",
    datasetEntry: "डेटासेट जानकारी",
    uses: "सामान्य उपयोग",
    sideEffects: "दर्ज किए गए साइड इफेक्ट्स",
    precautions: "दर्ज की गई सावधानियां",
    interactions: "दर्ज किए गए इंटरैक्शन",
    administration: "दवा लेने की जानकारी",
    seekHelp: "डॉक्टर की मदद कब लें",
    prescription: "प्रिस्क्रिप्शन की जानकारी",
    source: "जानकारी का स्रोत",
    unavailable: "इस दवा की एंट्री में जानकारी उपलब्ध नहीं है।",
    lookupDisclaimer: "यह जानकारी केवल प्रोजेक्ट डेटासेट से ली गई सामान्य शैक्षिक जानकारी है। इससे यह तय नहीं किया जा सकता कि कोई दवा आपके लिए सुरक्षित है या नहीं। डॉक्टर की सलाह के बिना दवा शुरू, बंद या उसमें बदलाव न करें।",
    activeMedicines: "सक्रिय दवाइयां",
    scheduleEntries: "शेड्यूल एंट्री",
    automatedReminders: "ऑटोमैटिक रिमाइंडर",
    adherence: "दवा लेने की ट्रैकिंग",
    no: "नहीं",
    unavailableStatus: "उपलब्ध नहीं",
    yourMedicines: "आपकी दवाइयां",
    schedule: "दवाइयों का शेड्यूल",
    addMedicine: "दवा जोड़ें",
    searchMedicine: "दवा खोजें...",
    noMedicines: "कोई दवा नहीं मिली",
    noMedicinesDescription: "दवाइयों का शेड्यूल मैनेज करने के लिए एक दवा जोड़ें।",
    active: "सक्रिय",
    delete: "दवा हटाएं",
    today: "आज",
    medicationPlan: "दवाइयों की योजना",
    noSchedule: "इस सेशन में कोई शेड्यूल एंट्री नहीं जोड़ी गई है।",
    reminders: "दवाइयों के रिमाइंडर",
    reminderDescription: "यह पेज नोटिफिकेशन नहीं भेजता। अपने हेल्थकेयर प्रोफेशनल द्वारा सुझाए गए रिमाइंडर टूल का उपयोग करें।",
    off: "बंद",
    safety: "दवा सुरक्षा",
    safetyDescription: "हमेशा अपने हेल्थकेयर प्रोफेशनल द्वारा बताई गई खुराक और निर्देशों का पालन करें।",
    warning: "अपने हेल्थकेयर प्रोफेशनल से सलाह लिए बिना निर्धारित दवा में बदलाव न करें और न ही उसे बंद करें।",
    medication: "दवा",
    addTitle: "दवा जोड़ें",
    close: "बंद करें",
    medicineName: "दवा का नाम",
    medicinePlaceholder2: "जैसे Paracetamol / दवा का नाम",
    medicineLanguageHint: "आप दवा का नाम और नोट्स हिंदी, Hinglish या English में लिख सकते हैं।",
    dosage: "खुराक",
    dosagePlaceholder: "जैसे 500 mg",
    frequency: "कितनी बार लें",
    once: "दिन में एक बार",
    twice: "दिन में दो बार",
    threeTimes: "दिन में तीन बार",
    asNeeded: "जरूरत पड़ने पर",
    time: "समय",
    duration: "अवधि",
    durationPlaceholder: "जैसे 7 दिन",
    photo: "दवा की फोटो (वैकल्पिक)",
    changePhoto: "फोटो बदलें",
    addPhoto: "फोटो जोड़ें",
    photoPreview: "दवा की फोटो",
    save: "दवा सेव करें",
  },

  hinglish: {
    eyebrow: "MEDICATION MANAGEMENT",
    title: "Medicine",
    titleHighlight: "Assistant",
    description: "Medicines ki general information search karein aur is session mein add kiye gaye schedule entries manage karein.",
    medicineInfo: "MEDICINE INFORMATION",
    searchGuide: "Medicine guide search karein",
    datasetDescription: "Member 4 ke local medicine dataset mein uses, side effects, precautions aur interactions ki information search karein.",
    medicinePlaceholder: "Medicine ka naam enter karein...",
    searchLabel: "Medicine information search karein",
    searching: "Searching...",
    searchGuideButton: "Search guide",
    enterMedicine: "Search karne ke liye medicine ka naam enter karein.",
    loadError: "Medicine information load nahi ho saki.",
    noMatch: "Project dataset mein is naam ki koi medicine nahi mili",
    checkSpelling: "Spelling check karein ya koi doosra naam try karein.",
    showing: "Showing",
    of: "mein se",
    matches: "matches",
    match: "match",
    categoryMissing: "Category available nahi hai",
    datasetEntry: "DATASET ENTRY",
    uses: "Common uses",
    sideEffects: "Listed side effects",
    precautions: "Listed precautions",
    interactions: "Listed interactions",
    administration: "Medicine lene ki information",
    seekHelp: "Medical help kab lein",
    prescription: "Prescription information",
    source: "Source note",
    unavailable: "Is medicine entry mein information available nahi hai.",
    lookupDisclaimer: "Ye sirf project dataset se li gayi general educational information hai. Isse ye decide nahi hota ki medicine aapke liye safe hai ya nahi. Qualified healthcare professional ki advice ke bina prescribed medicine start, stop ya change na karein.",
    activeMedicines: "Active Medicines",
    scheduleEntries: "Schedule Entries",
    automatedReminders: "Automated Reminders",
    adherence: "Adherence Tracking",
    no: "No",
    unavailableStatus: "Available nahi",
    yourMedicines: "YOUR MEDICATIONS",
    schedule: "Medicine Schedule",
    addMedicine: "Medicine Add karein",
    searchMedicine: "Medicine search karein...",
    noMedicines: "Koi medicine nahi mili",
    noMedicinesDescription: "Medicine schedule manage karne ke liye ek medicine add karein.",
    active: "Active",
    delete: "Medicine delete karein",
    today: "TODAY",
    medicationPlan: "Medication Plan",
    noSchedule: "Is session mein koi schedule entry add nahi hui hai.",
    reminders: "Medication reminders",
    reminderDescription: "Ye page notifications send nahi karta. Apne healthcare professional ke approved reminder tool ka use karein.",
    off: "OFF",
    safety: "Medication Safety",
    safetyDescription: "Apne healthcare professional ke diye gaye dosage aur instructions ko follow karein.",
    warning: "Healthcare professional se consult kiye bina prescribed medicines change ya stop na karein.",
    medication: "MEDICATION",
    addTitle: "Medicine Add karein",
    close: "Close",
    medicineName: "Medicine Name",
    medicinePlaceholder2: "e.g. Paracetamol / medicine name",
    medicineLanguageHint: "Medicine name aur notes Hindi, Hinglish ya English mein likh sakte hain.",
    dosage: "Dosage",
    dosagePlaceholder: "e.g. 500 mg",
    frequency: "Frequency",
    once: "Din mein ek baar",
    twice: "Din mein do baar",
    threeTimes: "Din mein teen baar",
    asNeeded: "Zarurat padne par",
    time: "Time",
    duration: "Duration",
    durationPlaceholder: "e.g. 7 days",
    photo: "Medicine photo (optional)",
    changePhoto: "Photo change karein",
    addPhoto: "Photo add karein",
    photoPreview: "Medicine preview",
    save: "Medicine Save karein",
  },
};

function Medicines() {
  const { language } = useLanguage();
  const t = translations[language] || translations.en;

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

    if (!form.name || !form.dosage || !form.time) return;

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
      setLookupError(t.enterMedicine);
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
      setSelectedMedicineInfo(
        response.results.length === 1 ? response.results[0] : null
      );
      setLookupDone(true);
    } catch (error) {
      setLookupError(error.message || t.loadError);
    } finally {
      setLookupLoading(false);
    }
  };

  const unavailable = t.unavailable;

  const filteredMedicines = medicines.filter((medicine) =>
    medicine.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="medicines-page">

      <section className="medicines-header">
        <div>
          <div className="medicines-eyebrow">
            <Pill size={14} />
            {t.eyebrow}
          </div>

          <h1>
            {t.title} <span>{t.titleHighlight}</span>
          </h1>

          <p>{t.description}</p>
        </div>

        <div className="medicine-header-icon">
          <Pill size={36} />
        </div>
      </section>

      <section className="medicine-lookup-card" aria-labelledby="medicine-lookup-title">
        <div className="medicine-lookup-heading">
          <div>
            <span className="medicine-small-label">{t.medicineInfo}</span>
            <h2 id="medicine-lookup-title">{t.searchGuide}</h2>
            <p>{t.datasetDescription}</p>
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
              placeholder={t.medicinePlaceholder}
              aria-label={t.searchLabel}
              maxLength={100}
              disabled={lookupLoading}
            />
          </div>

          <button className="add-medicine-btn" type="submit" disabled={lookupLoading}>
            {lookupLoading ? (
              <Loader2 size={16} className="medicine-spin" />
            ) : (
              <Search size={16} />
            )}
            {lookupLoading ? t.searching : t.searchGuideButton}
          </button>
        </form>

        {lookupError && (
          <div className="medicine-lookup-error" role="alert">
            <AlertCircle size={17} />
            {lookupError}
          </div>
        )}

        {lookupDone && medicineMatches.length === 0 && (
          <div className="medicine-lookup-empty" role="status">
            <Pill size={22} />
            <span>
              {t.noMatch} “{medicineQuery.trim()}”. {t.checkSpelling}
            </span>
          </div>
        )}

        {medicineMatches.length > 0 && (
          <div className="medicine-lookup-results">
            <div className="medicine-match-list" aria-label={t.medicineInfo}>
              <span className="medicine-small-label">
                {medicineMatchCount > medicineMatches.length
                  ? `${t.showing} ${medicineMatches.length} ${t.of} ${medicineMatchCount} ${t.matches}`
                  : `${medicineMatchCount} ${medicineMatchCount === 1 ? t.match : t.matches}`}
              </span>

              {medicineMatches.map((item) => (
                <button
                  type="button"
                  className={
                    selectedMedicineInfo?.name === item.name
                      ? "medicine-match active"
                      : "medicine-match"
                  }
                  key={item.name}
                  onClick={() => setSelectedMedicineInfo(item)}
                >
                  <strong>{item.name}</strong>
                  <span>{item.category || t.categoryMissing}</span>
                </button>
              ))}
            </div>

            {selectedMedicineInfo && (
              <article className="medicine-info-result" aria-live="polite">
                <div className="medicine-info-result-heading">
                  <div>
                    <span className="medicine-small-label">{t.datasetEntry}</span>
                    <h3>{selectedMedicineInfo.name}</h3>
                  </div>
                  <span>{selectedMedicineInfo.category || t.categoryMissing}</span>
                </div>

                <div className="medicine-info-columns">
                  <section>
                    <h4>{t.uses}</h4>
                    {Array.isArray(selectedMedicineInfo.uses) && selectedMedicineInfo.uses.length ? (
                      <ul>
                        {selectedMedicineInfo.uses.map((item) => <li key={item}>{item}</li>)}
                      </ul>
                    ) : <p>{unavailable}</p>}
                  </section>

                  <section>
                    <h4>{t.sideEffects}</h4>
                    {Array.isArray(selectedMedicineInfo.sideEffects) && selectedMedicineInfo.sideEffects.length ? (
                      <ul>
                        {selectedMedicineInfo.sideEffects.map((item) => <li key={item}>{item}</li>)}
                      </ul>
                    ) : <p>{unavailable}</p>}
                  </section>

                  <section>
                    <h4>{t.precautions}</h4>
                    <p>{selectedMedicineInfo.precautions || unavailable}</p>
                  </section>

                  <section>
                    <h4>{t.interactions}</h4>
                    {Array.isArray(selectedMedicineInfo.interactions) && selectedMedicineInfo.interactions.length ? (
                      <ul>
                        {selectedMedicineInfo.interactions.map((item) => <li key={item}>{item}</li>)}
                      </ul>
                    ) : <p>{unavailable}</p>}
                  </section>

                  <section>
                    <h4>{t.administration}</h4>
                    <p>{selectedMedicineInfo.administration || unavailable}</p>
                  </section>

                  <section>
                    <h4>{t.seekHelp}</h4>
                    <p>{selectedMedicineInfo.whenToSeekHelp || unavailable}</p>
                  </section>

                  <section>
                    <h4>{t.prescription}</h4>
                    <p>{selectedMedicineInfo.prescription || unavailable}</p>
                  </section>

                  <section>
                    <h4>{t.source}</h4>
                    <p>{selectedMedicineInfo.source || unavailable}</p>
                  </section>
                </div>
              </article>
            )}
          </div>
        )}

        <p className="medicine-lookup-disclaimer">{t.lookupDisclaimer}</p>
      </section>

      <section className="medicine-stats">
        <div className="medicine-stat-card">
          <div className="medicine-stat-icon"><Pill size={20} /></div>
          <div>
            <span>{t.activeMedicines}</span>
            <strong>{medicines.filter((medicine) => medicine.status === "Active").length}</strong>
          </div>
        </div>

        <div className="medicine-stat-card">
          <div className="medicine-stat-icon"><Clock3 size={20} /></div>
          <div>
            <span>{t.scheduleEntries}</span>
            <strong>{medicines.length}</strong>
          </div>
        </div>

        <div className="medicine-stat-card">
          <div className="medicine-stat-icon"><Bell size={20} /></div>
          <div>
            <span>{t.automatedReminders}</span>
            <strong>{t.no}</strong>
          </div>
        </div>

        <div className="medicine-stat-card">
          <div className="medicine-stat-icon"><CheckCircle2 size={20} /></div>
          <div>
            <span>{t.adherence}</span>
            <strong>{t.unavailableStatus}</strong>
          </div>
        </div>
      </section>

      <div className="medicine-layout">

        <main className="medicine-main">
          <div className="medicine-list-card">
            <div className="medicine-list-header">
              <div>
                <span className="medicine-small-label">{t.yourMedicines}</span>
                <h2>{t.schedule}</h2>
              </div>

              <button
                className="add-medicine-btn"
                onClick={() => setShowAdd(true)}
              >
                <Plus size={17} />
                {t.addMedicine}
              </button>
            </div>

            <div className="medicine-search">
              <Search size={17} />
              <input
                type="text"
                placeholder={t.searchMedicine}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="medicine-list">
              {filteredMedicines.length === 0 ? (
                <div className="empty-medicines">
                  <Pill size={35} />
                  <h3>{t.noMedicines}</h3>
                  <p>{t.noMedicinesDescription}</p>
                </div>
              ) : (
                filteredMedicines.map((medicine) => (
                  <div className="medicine-item" key={medicine.id}>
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
                        <h3>{medicine.name}</h3>
                        <span className="active-badge">{t.active}</span>
                      </div>

                      <p>{medicine.dosage}</p>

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
                      onClick={() => deleteMedicine(medicine.id)}
                      title={t.delete}
                      aria-label={t.delete}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>

        <aside className="medicine-side">

          <div className="today-card">
            <div className="today-title">
              <div className="today-icon"><CalendarDays size={18} /></div>
              <div>
                <span>{t.today}</span>
                <h3>{t.medicationPlan}</h3>
              </div>
            </div>

            {medicines.length ? medicines.map((medicine) => (
              <div className="today-dose" key={medicine.id}>
                <div className="dose-time">{medicine.time}</div>
                <div className="dose-line">
                  <strong>{medicine.name}</strong>
                  <span>{medicine.dosage}</span>
                </div>
                <CheckCircle2 size={18} className="dose-check" />
              </div>
            )) : (
              <p className="medicine-plan-empty">{t.noSchedule}</p>
            )}
          </div>

          <div className="reminder-card">
            <div className="reminder-icon"><Bell size={20} /></div>
            <div>
              <strong>{t.reminders}</strong>
              <p>{t.reminderDescription}</p>
            </div>
            <div className="reminder-status">{t.off}</div>
          </div>

          <div className="medicine-safety">
            <div className="safety-icon"><ShieldCheck size={19} /></div>
            <div>
              <strong>{t.safety}</strong>
              <p>{t.safetyDescription}</p>
            </div>
          </div>

          <div className="medicine-warning">
            <AlertCircle size={18} />
            <p>{t.warning}</p>
          </div>

        </aside>
      </div>

      {showAdd && (
        <div
          className="medicine-modal-overlay"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="medicine-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span>{t.medication}</span>
                <h2>{t.addTitle}</h2>
              </div>

              <button
                onClick={() => setShowAdd(false)}
                aria-label={t.close}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={addMedicine}>
              <div className="modal-field">
                <label>{t.medicineName}</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder={t.medicinePlaceholder2}
                  required
                />
                <small className="medicine-language-hint">
                  {t.medicineLanguageHint}
                </small>
              </div>

              <div className="modal-field">
                <label>{t.dosage}</label>
                <input
                  name="dosage"
                  value={form.dosage}
                  onChange={handleChange}
                  placeholder={t.dosagePlaceholder}
                  required
                />
              </div>

              <div className="modal-field">
                <label>{t.frequency}</label>
                <select
                  name="frequency"
                  value={form.frequency}
                  onChange={handleChange}
                >
                  <option value="Once a day">{t.once}</option>
                  <option value="Twice a day">{t.twice}</option>
                  <option value="Three times a day">{t.threeTimes}</option>
                  <option value="As needed">{t.asNeeded}</option>
                </select>
              </div>

              <div className="modal-two">
                <div className="modal-field">
                  <label>{t.time}</label>
                  <input
                    type="time"
                    name="time"
                    value={form.time}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="modal-field">
                  <label>{t.duration}</label>
                  <input
                    name="duration"
                    value={form.duration}
                    onChange={handleChange}
                    placeholder={t.durationPlaceholder}
                  />
                </div>
              </div>

              <div className="modal-field">
                <label>{t.photo}</label>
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
                    {form.photo ? t.changePhoto : t.addPhoto}
                  </label>

                  {form.photo && (
                    <img
                      className="medicine-photo-preview"
                      src={form.photo}
                      alt={t.photoPreview}
                    />
                  )}
                </div>
              </div>

              <button type="submit" className="save-medicine-btn">
                <Plus size={18} />
                {t.save}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Medicines;
