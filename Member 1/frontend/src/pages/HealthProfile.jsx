
import { useEffect, useState } from "react";
import {
  UserRound,
  Phone,
  Mail,
  MapPin,
  HeartPulse,
  ShieldCheck,
  AlertCircle,
  Pill,
  Users,
  Activity,
  Save,
} from "lucide-react";

import {
  getHealthRecord,
  saveHealthRecord,
} from "../services/healthApi.js";

import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

import "./HealthProfile.css";

const allergyOptions = [
  "No known allergies",
  "Dust",
  "Pollen",
  "Pets / Animals",
  "Peanuts",
  "Tree Nuts",
  "Milk / Dairy",
  "Eggs",
  "Gluten / Wheat",
  "Shellfish",
  "Fish",
  "Medicines",
  "Insect Stings",
  "Cosmetics / Chemicals",
  "Other",
];

const initialProfile = {
  fullName: "",
  dateOfBirth: "",
  gender: "",
  bloodGroup: "",
  phone: "",
  email: "",
  address: "",
  emergencyName: "",
  emergencyRelation: "",
  emergencyPhone: "",
  allergies: [],
  medicalHistory: "",
  medications: "",
  lifestyle: "",
  additionalNotes: "",
};

// Local translations for Health Profile
const profileTranslations = {
  en: {
    myHealth: "MY HEALTH",
    title: "Health Profile",
    intro: "Keep your personal and medical information updated in one place.",
    save: "Save Profile",
    saving: "Saving...",
    loading: "Loading your saved health information...",
    loadError: "Unable to load your health profile.",
    saveError: "Unable to save your health profile.",
    saved: "Health profile saved successfully.",
    guidance: "Keep this information accurate so AI HealthMate can provide more relevant healthcare assistance.",

    yourHealth: "Your health information",
    personal: "Personal Information",
    personalDesc: "Your basic personal details",
    fullName: "Full Name",
    enterName: "Enter your full name",
    dob: "Date of Birth",
    gender: "Gender",
    selectGender: "Select gender",
    male: "Male",
    female: "Female",
    other: "Other",
    prefer: "Prefer not to say",
    bloodGroup: "Blood Group",
    selectBlood: "Select blood group",

    contact: "Contact Information",
    contactDesc: "Your contact and location details",
    phone: "Phone Number",
    enterPhone: "Enter phone number",
    email: "Email Address",
    enterEmail: "Enter email address",
    address: "Address",
    enterAddress: "Enter your address",

    medical: "Medical Information",
    medicalDesc: "Important information about your health",
    allergies: "Allergies",
    searchAllergy: "Search or type an allergy",
    add: "Add",
    noAllergy: "No allergy information added.",
    history: "Medical History",
    historyPlaceholder: "Mention previous illnesses, surgeries, chronic conditions, etc.",
    medications: "Current Medications",
    medicationsPlaceholder: "List any medicines you currently take...",

    emergency: "Emergency Contact",
    emergencyDesc: "Someone who can be contacted in an emergency",
    contactName: "Contact Name",
    emergencyName: "Emergency contact name",
    relationship: "Relationship",
    relationshipPlaceholder: "Example: Father, Mother, Spouse",
    emergencyPhone: "Emergency Phone",
    emergencyPhonePlaceholder: "Emergency contact number",

    lifestyle: "Lifestyle Information",
    lifestyleDesc: "Information that may help understand your lifestyle",
    habits: "Lifestyle & Habits",
    lifestylePlaceholder: "Example: Exercise routine, dietary preferences, etc.",
    notes: "Additional Notes",
    notesPlaceholder: "Any other health information you want to keep in your profile...",

    privacy: "Privacy note:",
    privacyDesc: "Only add health information that you are comfortable storing in this application. Your saved information is linked to your signed-in account.",

    allergiesOptions: {
      "No known allergies": "No known allergies",
      Dust: "Dust",
      Pollen: "Pollen",
      "Pets / Animals": "Pets / Animals",
      Peanuts: "Peanuts",
      "Tree Nuts": "Tree Nuts",
      "Milk / Dairy": "Milk / Dairy",
      Eggs: "Eggs",
      "Gluten / Wheat": "Gluten / Wheat",
      Shellfish: "Shellfish",
      Fish: "Fish",
      Medicines: "Medicines",
      "Insect Stings": "Insect Stings",
      "Cosmetics / Chemicals": "Cosmetics / Chemicals",
      Other: "Other",
    },
  },

  hi: {
    myHealth: "मेरा स्वास्थ्य",
    title: "हेल्थ प्रोफाइल",
    intro: "अपनी व्यक्तिगत और मेडिकल जानकारी एक ही जगह अपडेट रखें।",
    save: "प्रोफाइल सेव करें",
    saving: "सेव हो रहा है...",
    loading: "आपकी सेव की गई स्वास्थ्य जानकारी लोड हो रही है...",
    loadError: "आपकी हेल्थ प्रोफाइल लोड नहीं हो पाई।",
    saveError: "आपकी हेल्थ प्रोफाइल सेव नहीं हो पाई।",
    saved: "हेल्थ प्रोफाइल सफलतापूर्वक सेव हो गई।",
    guidance: "सही जानकारी देने से AI HealthMate आपको अधिक उपयोगी हेल्थकेयर सहायता प्रदान कर सकता है।",

    yourHealth: "आपकी स्वास्थ्य जानकारी",
    personal: "व्यक्तिगत जानकारी",
    personalDesc: "आपकी बुनियादी व्यक्तिगत जानकारी",
    fullName: "पूरा नाम",
    enterName: "अपना पूरा नाम दर्ज करें",
    dob: "जन्म तिथि",
    gender: "लिंग",
    selectGender: "लिंग चुनें",
    male: "पुरुष",
    female: "महिला",
    other: "अन्य",
    prefer: "बताना नहीं चाहते",
    bloodGroup: "ब्लड ग्रुप",
    selectBlood: "ब्लड ग्रुप चुनें",

    contact: "संपर्क जानकारी",
    contactDesc: "आपकी संपर्क और स्थान संबंधी जानकारी",
    phone: "फोन नंबर",
    enterPhone: "फोन नंबर दर्ज करें",
    email: "ईमेल पता",
    enterEmail: "ईमेल पता दर्ज करें",
    address: "पता",
    enterAddress: "अपना पता दर्ज करें",

    medical: "मेडिकल जानकारी",
    medicalDesc: "आपके स्वास्थ्य से जुड़ी महत्वपूर्ण जानकारी",
    allergies: "एलर्जी",
    searchAllergy: "एलर्जी खोजें या लिखें",
    add: "जोड़ें",
    noAllergy: "अभी तक कोई एलर्जी जानकारी नहीं जोड़ी गई है।",
    history: "मेडिकल हिस्ट्री",
    historyPlaceholder: "पिछली बीमारियों, सर्जरी या लंबे समय से चल रही स्वास्थ्य समस्याओं का उल्लेख करें।",
    medications: "वर्तमान दवाइयाँ",
    medicationsPlaceholder: "वर्तमान में ली जा रही दवाइयों के नाम लिखें...",

    emergency: "आपातकालीन संपर्क",
    emergencyDesc: "आपातकाल में संपर्क किया जा सकने वाला व्यक्ति",
    contactName: "संपर्क व्यक्ति का नाम",
    emergencyName: "आपातकालीन संपर्क का नाम",
    relationship: "रिश्ता",
    relationshipPlaceholder: "उदाहरण: पिता, माता",
    emergencyPhone: "आपातकालीन फोन नंबर",
    emergencyPhonePlaceholder: "आपातकालीन संपर्क का नंबर",

    lifestyle: "जीवनशैली की जानकारी",
    lifestyleDesc: "आपकी जीवनशैली को समझने में मदद करने वाली जानकारी",
    habits: "जीवनशैली और आदतें",
    lifestylePlaceholder: "उदाहरण: व्यायाम, खानपान की आदतें आदि।",
    notes: "अतिरिक्त जानकारी",
    notesPlaceholder: "अन्य स्वास्थ्य जानकारी जो आप अपनी प्रोफाइल में रखना चाहते हैं...",

    privacy: "गोपनीयता सूचना:",
    privacyDesc: "केवल वही स्वास्थ्य जानकारी जोड़ें जिसे आप इस एप्लिकेशन में सेव करने के लिए सहमत हैं। आपकी सेव की गई जानकारी आपके लॉगिन अकाउंट से जुड़ी होती है।",

    allergiesOptions: {
      "No known allergies": "कोई ज्ञात एलर्जी नहीं",
      Dust: "धूल",
      Pollen: "पराग",
      "Pets / Animals": "पालतू जानवर",
      Peanuts: "मूंगफली",
      "Tree Nuts": "ट्री नट्स",
      "Milk / Dairy": "दूध और डेयरी",
      Eggs: "अंडे",
      "Gluten / Wheat": "ग्लूटेन / गेहूँ",
      Shellfish: "शेलफिश",
      Fish: "मछली",
      Medicines: "दवाइयाँ",
      "Insect Stings": "कीड़े के डंक",
      "Cosmetics / Chemicals": "कॉस्मेटिक्स / केमिकल्स",
      Other: "अन्य",
    },
  },

  hinglish: {
    myHealth: "MY HEALTH",
    title: "Health Profile",
    intro: "Apni personal aur medical information ek hi jagah updated rakhein.",
    save: "Save Profile",
    saving: "Saving...",
    loading: "Aapki saved health information load ho rahi hai...",
    loadError: "Aapki health profile load nahi ho payi.",
    saveError: "Aapki health profile save nahi ho payi.",
    saved: "Health profile successfully save ho gayi.",
    guidance: "Accurate information rakhein taaki AI HealthMate aapko better healthcare assistance de sake.",

    yourHealth: "Your health information",
    personal: "Personal Information",
    personalDesc: "Aapki basic personal details",
    fullName: "Full Name",
    enterName: "Apna full name enter karein",
    dob: "Date of Birth",
    gender: "Gender",
    selectGender: "Gender select karein",
    male: "Male",
    female: "Female",
    other: "Other",
    prefer: "Prefer not to say",
    bloodGroup: "Blood Group",
    selectBlood: "Blood Group select karein",

    contact: "Contact Information",
    contactDesc: "Aapki contact aur location details",
    phone: "Phone Number",
    enterPhone: "Phone number enter karein",
    email: "Email Address",
    enterEmail: "Email address enter karein",
    address: "Address",
    enterAddress: "Apna address enter karein",

    medical: "Medical Information",
    medicalDesc: "Aapki health se related important information",
    allergies: "Allergies",
    searchAllergy: "Allergy search karein ya type karein",
    add: "Add",
    noAllergy: "Abhi tak koi allergy information add nahi hui hai.",
    history: "Medical History",
    historyPlaceholder: "Previous illnesses, surgeries ya chronic conditions mention karein.",
    medications: "Current Medications",
    medicationsPlaceholder: "Jo medicines aap currently le rahe hain unke naam likhein...",

    emergency: "Emergency Contact",
    emergencyDesc: "Emergency mein contact kiya ja sakne wala person",
    contactName: "Contact Name",
    emergencyName: "Emergency contact ka naam",
    relationship: "Relationship",
    relationshipPlaceholder: "Example: Father, Mother",
    emergencyPhone: "Emergency Phone",
    emergencyPhonePlaceholder: "Emergency contact number",

    lifestyle: "Lifestyle Information",
    lifestyleDesc: "Aapki lifestyle ko understand karne mein helpful information",
    habits: "Lifestyle & Habits",
    lifestylePlaceholder: "Example: Exercise routine, dietary preferences, etc.",
    notes: "Additional Notes",
    notesPlaceholder: "Koi aur health information jo aap profile mein rakhna chahte hain...",

    privacy: "Privacy note:",
    privacyDesc: "Sirf wahi health information add karein jise aap is application mein store karna chahte hain. Aapki saved information aapke signed-in account se linked hoti hai.",

    allergiesOptions: {
      "No known allergies": "No known allergies",
      Dust: "Dust",
      Pollen: "Pollen",
      "Pets / Animals": "Pets / Animals",
      Peanuts: "Peanuts",
      "Tree Nuts": "Tree Nuts",
      "Milk / Dairy": "Milk / Dairy",
      Eggs: "Eggs",
      "Gluten / Wheat": "Gluten / Wheat",
      Shellfish: "Shellfish",
      Fish: "Fish",
      Medicines: "Medicines",
      "Insect Stings": "Insect Stings",
      "Cosmetics / Chemicals": "Cosmetics / Chemicals",
      Other: "Other",
    },
  },
};

function profileFromApi(record) {
  return {
    fullName: record.name || "",
    dateOfBirth: record.date_of_birth || "",
    gender: record.gender || "",
    bloodGroup: record.blood_group || "",
    phone: record.phone || "",
    email: record.email || "",
    address: record.address || "",
    emergencyName: record.emergency_name || "",
    emergencyRelation: record.emergency_relation || "",
    emergencyPhone: record.emergency_phone || "",
    allergies: Array.isArray(record.allergies) ? record.allergies : [],
    medicalHistory: record.medical_history || "",
    medications: record.medications || "",
    lifestyle: record.lifestyle || "",
    additionalNotes: record.additional_notes || "",
  };
}

function profileToApi(profile) {
  return {
    name: profile.fullName.trim(),
    date_of_birth: profile.dateOfBirth || null,
    gender: profile.gender || null,
    blood_group: profile.bloodGroup || null,
    phone: profile.phone.trim() || null,
    email: profile.email.trim(),
    address: profile.address.trim() || null,
    emergency_name: profile.emergencyName.trim() || null,
    emergency_relation: profile.emergencyRelation.trim() || null,
    emergency_phone: profile.emergencyPhone.trim() || null,
    allergies: profile.allergies,
    medical_history: profile.medicalHistory.trim() || null,
    medications: profile.medications.trim() || null,
    lifestyle: profile.lifestyle.trim() || null,
    additional_notes: profile.additionalNotes.trim() || null,
  };
}

const HealthProfile = () => {
  const { language } = useLanguage();
  const { syncUserFields } = useAuth();

  const tr = profileTranslations[language] || profileTranslations.en;

  const [profile, setProfile] = useState(initialProfile);
  const [allergySearch, setAllergySearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getHealthRecord()
      .then((record) => {
        if (active) {
          setProfile(profileFromApi(record));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError(tr.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setSaved(false);
    setError("");

    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAllergyChange = (allergy) => {
    setSaved(false);

    setProfile((prev) => {
      const currentAllergies = prev.allergies || [];

      if (allergy === "No known allergies") {
        if (currentAllergies.includes("No known allergies")) {
          return {
            ...prev,
            allergies: [],
          };
        }

        return {
          ...prev,
          allergies: ["No known allergies"],
        };
      }

      let updatedAllergies = currentAllergies.filter(
        (item) => item !== "No known allergies"
      );

      if (updatedAllergies.includes(allergy)) {
        updatedAllergies = updatedAllergies.filter(
          (item) => item !== allergy
        );
      } else {
        updatedAllergies = [...updatedAllergies, allergy];
      }

      return {
        ...prev,
        allergies: updatedAllergies,
      };
    });
  };

  const addCustomAllergy = () => {
    const allergy = allergySearch.trim();

    if (!allergy) return;

    const existing = [...allergyOptions, ...profile.allergies].some(
      (item) => item.toLowerCase() === allergy.toLowerCase()
    );

    if (!existing) handleAllergyChange(allergy);

    setAllergySearch("");
  };

  const customAllergies = profile.allergies.filter(
    (allergy) => !allergyOptions.includes(allergy)
  );

  const visibleAllergies = [...allergyOptions, ...customAllergies].filter(
    (allergy) =>
      allergy.toLowerCase().includes(allergySearch.trim().toLowerCase()) ||
      (tr.allergiesOptions[allergy] || "").toLowerCase().includes(
        allergySearch.trim().toLowerCase()
      )
  );

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSaved(false);

    try {
      const savedRecord = await saveHealthRecord(profileToApi(profile));

      setProfile(profileFromApi(savedRecord));
      syncUserFields(savedRecord);
      setSaved(true);
    } catch {
      setError(tr.saveError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="health-profile-page">

      {/* HEADER */}
      <div className="health-profile-header">
        <div className="header-left">
          <div className="profile-main-icon">
            <HeartPulse size={28} />
          </div>

          <div>
            <span className="page-kicker">{tr.myHealth}</span>
            <h1>{tr.title}</h1>
            <p>{tr.intro}</p>
          </div>
        </div>

        <button
          className="save-profile-btn"
          onClick={handleSave}
          disabled={loading || saving || !loaded}
        >
          <Save size={17} />
          {saving ? tr.saving : tr.save}
        </button>
      </div>

      {/* STATUS */}
      <div className="profile-status-card">
        <div className="status-icon">
          <ShieldCheck size={23} />
        </div>

        <div>
          <h3>{tr.yourHealth}</h3>

          <p role={error ? "alert" : undefined}>
            {error ||
              (saved
                ? tr.saved
                : loading
                ? tr.loading
                : tr.guidance)}
          </p>
        </div>
      </div>

      {/* PERSONAL INFORMATION */}
      <section className="profile-section">
        <div className="section-title">
          <div className="section-title-icon blue">
            <UserRound size={20} />
          </div>

          <div>
            <h2>{tr.personal}</h2>
            <p>{tr.personalDesc}</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label>{tr.fullName}</label>

            <input
              type="text"
              name="fullName"
              value={profile.fullName}
              onChange={handleChange}
              placeholder={tr.enterName}
            />
          </div>

          <div className="form-group">
            <label>{tr.dob}</label>

            <input
              type="date"
              name="dateOfBirth"
              value={profile.dateOfBirth}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>{tr.gender}</label>

            <select
              name="gender"
              value={profile.gender}
              onChange={handleChange}
            >
              <option value="">{tr.selectGender}</option>
              <option value="Male">{tr.male}</option>
              <option value="Female">{tr.female}</option>
              <option value="Other">{tr.other}</option>
              <option value="Prefer not to say">{tr.prefer}</option>
            </select>
          </div>

          <div className="form-group">
            <label>{tr.bloodGroup}</label>

            <select
              name="bloodGroup"
              value={profile.bloodGroup}
              onChange={handleChange}
            >
              <option value="">{tr.selectBlood}</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
            </select>
          </div>
        </div>
      </section>

      {/* CONTACT INFORMATION */}
      <section className="profile-section">
        <div className="section-title">
          <div className="section-title-icon teal">
            <Phone size={20} />
          </div>

          <div>
            <h2>{tr.contact}</h2>
            <p>{tr.contactDesc}</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label>
              <Phone size={14} />
              {tr.phone}
            </label>

            <input
              type="tel"
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              placeholder={tr.enterPhone}
            />
          </div>

          <div className="form-group">
            <label>
              <Mail size={14} />
              {tr.email}
            </label>

            <input
              type="email"
              name="email"
              value={profile.email}
              onChange={handleChange}
              placeholder={tr.enterEmail}
            />
          </div>

          <div className="form-group full-width">
            <label>
              <MapPin size={14} />
              {tr.address}
            </label>

            <textarea
              name="address"
              value={profile.address}
              onChange={handleChange}
              placeholder={tr.enterAddress}
              rows="3"
            />
          </div>
        </div>
      </section>

      {/* MEDICAL INFORMATION */}
      <section className="profile-section">
        <div className="section-title">
          <div className="section-title-icon red">
            <Activity size={20} />
          </div>

          <div>
            <h2>{tr.medical}</h2>
            <p>{tr.medicalDesc}</p>
          </div>
        </div>

        <div className="form-grid">

          {/* ALLERGIES */}
          <div className="form-group full-width">
            <label>
              <AlertCircle size={14} />
              {tr.allergies}
            </label>

            <div className="allergy-search-row">
              <input
                type="search"
                className="allergy-search-input"
                value={allergySearch}
                onChange={(event) => setAllergySearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addCustomAllergy();
                  }
                }}
                placeholder={tr.searchAllergy}
                aria-label={tr.searchAllergy}
              />

              {allergySearch.trim() &&
                ![...allergyOptions, ...profile.allergies].some(
                  (item) =>
                    item.toLowerCase() === allergySearch.trim().toLowerCase()
                ) && (
                  <button
                    type="button"
                    className="add-allergy-btn"
                    onClick={addCustomAllergy}
                  >
                    {tr.add} “{allergySearch.trim()}”
                  </button>
                )}
            </div>

            <div className="allergy-options">
              {visibleAllergies.map((allergy) => {
                const selected = profile.allergies.includes(allergy);

                return (
                  <button
                    type="button"
                    key={allergy}
                    className={`allergy-option ${
                      selected ? "selected" : ""
                    }`}
                    onClick={() => handleAllergyChange(allergy)}
                  >
                    <span className="allergy-check">
                      {selected && "✓"}
                    </span>

                    <span>
                      {tr.allergiesOptions[allergy] || allergy}
                    </span>
                  </button>
                );
              })}
            </div>

            {profile.allergies.length === 0 && (
              <p className="empty-field">{tr.noAllergy}</p>
            )}
          </div>

          {/* MEDICAL HISTORY */}
          <div className="form-group full-width">
            <label>
              <HeartPulse size={14} />
              {tr.history}
            </label>

            <textarea
              name="medicalHistory"
              value={profile.medicalHistory}
              onChange={handleChange}
              placeholder={tr.historyPlaceholder}
              rows="4"
            />
          </div>

          {/* MEDICATIONS */}
          <div className="form-group full-width">
            <label>
              <Pill size={14} />
              {tr.medications}
            </label>

            <textarea
              name="medications"
              value={profile.medications}
              onChange={handleChange}
              placeholder={tr.medicationsPlaceholder}
              rows="3"
            />
          </div>
        </div>
      </section>

      {/* EMERGENCY CONTACT */}
      <section className="profile-section emergency-section">
        <div className="section-title">
          <div className="section-title-icon orange">
            <Users size={20} />
          </div>

          <div>
            <h2>{tr.emergency}</h2>
            <p>{tr.emergencyDesc}</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label>{tr.contactName}</label>

            <input
              type="text"
              name="emergencyName"
              value={profile.emergencyName}
              onChange={handleChange}
              placeholder={tr.emergencyName}
            />
          </div>

          <div className="form-group">
            <label>{tr.relationship}</label>

            <input
              type="text"
              name="emergencyRelation"
              value={profile.emergencyRelation}
              onChange={handleChange}
              placeholder={tr.relationshipPlaceholder}
            />
          </div>

          <div className="form-group">
            <label>{tr.emergencyPhone}</label>

            <input
              type="tel"
              name="emergencyPhone"
              value={profile.emergencyPhone}
              onChange={handleChange}
              placeholder={tr.emergencyPhonePlaceholder}
            />
          </div>
        </div>
      </section>

      {/* LIFESTYLE */}
      <section className="profile-section">
        <div className="section-title">
          <div className="section-title-icon green">
            <Activity size={20} />
          </div>

          <div>
            <h2>{tr.lifestyle}</h2>
            <p>{tr.lifestyleDesc}</p>
          </div>
        </div>

        <div className="form-grid">
          <div className="form-group full-width">
            <label>{tr.habits}</label>

            <textarea
              name="lifestyle"
              value={profile.lifestyle}
              onChange={handleChange}
              placeholder={tr.lifestylePlaceholder}
              rows="4"
            />
          </div>

          <div className="form-group full-width">
            <label>{tr.notes}</label>

            <textarea
              name="additionalNotes"
              value={profile.additionalNotes}
              onChange={handleChange}
              placeholder={tr.notesPlaceholder}
              rows="4"
            />
          </div>
        </div>
      </section>

      {/* PRIVACY NOTE */}
      <div className="profile-note">
        <ShieldCheck size={18} />

        <p>
          <strong>{tr.privacy}</strong> {tr.privacyDesc}
        </p>
      </div>

    </div>
  );
};

export default HealthProfile;
