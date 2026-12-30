import { useEffect, useMemo, useState } from "react";
import {
  HeartPulse,
  Weight,
  Ruler,
  Edit3,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  ShieldCheck,
  Pill,
  ClipboardList,
  UserRound,
} from "lucide-react";

import { getHealthRecord, saveHealthRecord } from "../services/healthApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import "./MyHealth.css";

const COPY = {
  en: {
    eyebrow: "MY HEALTH",
    title: "Your Health,",
    titleHighlight: " Your Data.",
    description: "Keep your important health information organized and easily accessible in one place.",
    success: "Health information saved successfully.",
    profile: "HEALTH PROFILE",
    personalInfo: "Personal Health Information",
    loading: "Loading your saved information...",
    profileDescription: "Keep your information updated for better health tracking.",
    edit: "Edit Health",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving...",
    personalSection: "PERSONAL INFORMATION",
    basicDetails: "Basic Health Details",
    age: "Age",
    gender: "Gender",
    bloodGroup: "Blood Group",
    height: "Height",
    weight: "Weight",
    years: "years",
    select: "Select",
    male: "Male",
    female: "Female",
    other: "Other",
    preferNot: "Prefer not to say",
    healthProfile: "YOUR HEALTH PROFILE",
    medicalSummary: "Medical Summary",
    updateProfile: "Update profile",
    allergies: "Allergies",
    medicalHistory: "Medical History",
    medications: "Medications",
    emergencyContact: "Emergency Contact",
    notAdded: "Not added",
    noneAdded: "None added",
    bodyMetrics: "BODY METRICS",
    measurements: "Body Measurements",
    bmi: "BMI",
    notAvailable: "Not available",
    addMeasurements: "Add height and weight to calculate",
    belowNormal: "Below normal range",
    normal: "Normal range",
    aboveNormal: "Above normal range",
    high: "High range",
    disclaimer: "Your saved health profile is for personal reference. It should not be used as a substitute for professional medical diagnosis or treatment.",
    loadError: "Unable to load your health information.",
    saveError: "Unable to save your health information.",
  },

  hi: {
    eyebrow: "मेरा स्वास्थ्य",
    title: "आपका स्वास्थ्य,",
    titleHighlight: " आपका डेटा।",
    description: "अपनी ज़रूरी स्वास्थ्य जानकारी को एक ही जगह व्यवस्थित और आसानी से उपलब्ध रखें।",
    success: "स्वास्थ्य की जानकारी सफलतापूर्वक सेव हो गई।",
    profile: "हेल्थ प्रोफाइल",
    personalInfo: "व्यक्तिगत स्वास्थ्य जानकारी",
    loading: "आपकी सेव की गई जानकारी लोड हो रही है...",
    profileDescription: "बेहतर हेल्थ ट्रैकिंग के लिए अपनी जानकारी अपडेट रखें।",
    edit: "हेल्थ एडिट करें",
    cancel: "रद्द करें",
    save: "सेव करें",
    saving: "सेव हो रहा है...",
    personalSection: "व्यक्तिगत जानकारी",
    basicDetails: "स्वास्थ्य की बुनियादी जानकारी",
    age: "उम्र",
    gender: "लिंग",
    bloodGroup: "ब्लड ग्रुप",
    height: "लंबाई",
    weight: "वज़न",
    years: "वर्ष",
    select: "चुनें",
    male: "पुरुष",
    female: "महिला",
    other: "अन्य",
    preferNot: "बताना नहीं चाहते",
    healthProfile: "आपकी हेल्थ प्रोफाइल",
    medicalSummary: "मेडिकल सारांश",
    updateProfile: "प्रोफाइल अपडेट करें",
    allergies: "एलर्जी",
    medicalHistory: "मेडिकल हिस्ट्री",
    medications: "दवाइयाँ",
    emergencyContact: "इमरजेंसी संपर्क",
    notAdded: "जोड़ा नहीं गया",
    noneAdded: "कोई जानकारी नहीं",
    bodyMetrics: "शारीरिक माप",
    measurements: "शरीर का माप",
    bmi: "BMI",
    notAvailable: "उपलब्ध नहीं",
    addMeasurements: "BMI निकालने के लिए लंबाई और वज़न जोड़ें",
    belowNormal: "सामान्य से कम रेंज",
    normal: "सामान्य रेंज",
    aboveNormal: "सामान्य से अधिक रेंज",
    high: "उच्च रेंज",
    disclaimer: "आपकी सेव की गई हेल्थ प्रोफाइल व्यक्तिगत जानकारी के लिए है। इसे डॉक्टर की जांच या इलाज का विकल्प न मानें।",
    loadError: "आपकी स्वास्थ्य जानकारी लोड नहीं हो सकी।",
    saveError: "आपकी स्वास्थ्य जानकारी सेव नहीं हो सकी।",
  },

  hinglish: {
    eyebrow: "MY HEALTH",
    title: "Aapki Health,",
    titleHighlight: " Aapka Data.",
    description: "Apni important health information ko ek hi jagah organized aur easily accessible rakhein.",
    success: "Health information successfully save ho gayi.",
    profile: "HEALTH PROFILE",
    personalInfo: "Personal Health Information",
    loading: "Aapki saved information load ho rahi hai...",
    profileDescription: "Better health tracking ke liye apni information updated rakhein.",
    edit: "Edit Health",
    cancel: "Cancel",
    save: "Save Karein",
    saving: "Save ho raha hai...",
    personalSection: "PERSONAL INFORMATION",
    basicDetails: "Basic Health Details",
    age: "Age",
    gender: "Gender",
    bloodGroup: "Blood Group",
    height: "Height",
    weight: "Weight",
    years: "years",
    select: "Select karein",
    male: "Male",
    female: "Female",
    other: "Other",
    preferNot: "Prefer not to say",
    healthProfile: "YOUR HEALTH PROFILE",
    medicalSummary: "Medical Summary",
    updateProfile: "Profile Update Karein",
    allergies: "Allergies",
    medicalHistory: "Medical History",
    medications: "Medications",
    emergencyContact: "Emergency Contact",
    notAdded: "Add nahi kiya gaya",
    noneAdded: "Koi information nahi",
    bodyMetrics: "BODY METRICS",
    measurements: "Body Measurements",
    bmi: "BMI",
    notAvailable: "Available nahi",
    addMeasurements: "BMI calculate karne ke liye height aur weight add karein",
    belowNormal: "Normal range se kam",
    normal: "Normal range",
    aboveNormal: "Normal range se zyada",
    high: "High range",
    disclaimer: "Aapki saved health profile personal reference ke liye hai. Ise professional medical diagnosis ya treatment ka substitute na samjhein.",
    loadError: "Aapki health information load nahi ho paayi.",
    saveError: "Aapki health information save nahi ho paayi.",
  },
};

function recordFromApi(record) {
  return {
    age: record.age == null ? "" : String(record.age),
    gender: record.gender || "",
    bloodGroup: record.blood_group || "",
    height: record.height == null ? "" : String(record.height),
    weight: record.weight == null ? "" : String(record.weight),
    allergies: Array.isArray(record.allergies) ? record.allergies : [],
    medicalHistory: record.medical_history || "",
    medications: record.medications || "",
    emergencyName: record.emergency_name || "",
    emergencyPhone: record.emergency_phone || "",
  };
}

function MyHealth() {
  const { syncUserFields } = useAuth();
  const { language } = useLanguage();
  const t = COPY[language] || COPY.en;

  const [isEditing, setIsEditing] = useState(false);
  const [healthData, setHealthData] = useState({
    age: "",
    gender: "",
    bloodGroup: "",
    height: "",
    weight: "",
    allergies: [],
    medicalHistory: "",
    medications: "",
    emergencyName: "",
    emergencyPhone: "",
  });

  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getHealthRecord()
      .then((record) => {
        if (active) {
          setHealthData(recordFromApi(record));
          setLoaded(true);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || t.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateValue = (field, value) => {
    setSaved(false);
    setHealthData((previous) => ({ ...previous, [field]: value }));
  };

  const bmi = useMemo(() => {
    const height = Number(healthData.height);
    const weight = Number(healthData.weight);

    if (
      !Number.isFinite(height) ||
      !Number.isFinite(weight) ||
      height <= 0 ||
      weight <= 0
    ) {
      return t.notAvailable;
    }

    return (weight / ((height / 100) ** 2)).toFixed(1);
  }, [healthData.height, healthData.weight, t.notAvailable]);

  const bmiStatus = useMemo(() => {
    const value = Number(bmi);

    if (!Number.isFinite(value) || value <= 0) return t.addMeasurements;
    if (value < 18.5) return t.belowNormal;
    if (value < 25) return t.normal;
    if (value < 30) return t.aboveNormal;

    return t.high;
  }, [bmi, t]);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSaved(false);

    try {
      const record = await saveHealthRecord({
        age: healthData.age === "" ? null : Number(healthData.age),
        gender: healthData.gender || null,
        blood_group: healthData.bloodGroup || null,
        height: healthData.height === "" ? null : Number(healthData.height),
        weight: healthData.weight === "" ? null : Number(healthData.weight),
      });

      setHealthData(recordFromApi(record));
      syncUserFields(record);
      setIsEditing(false);
      setSaved(true);
    } catch (requestError) {
      setError(requestError.message || t.saveError);
    } finally {
      setSaving(false);
    }
  };

  const genderOptions = [
    { value: "Male", label: t.male },
    { value: "Female", label: t.female },
    { value: "Other", label: t.other },
    { value: "Prefer not to say", label: t.preferNot },
  ];

  return (
    <div className="my-health-page">
      <div className="my-health-header">
        <div>
          <div className="my-health-eyebrow">
            <HeartPulse size={14} />
            {t.eyebrow}
          </div>

          <h1>
            {t.title}
            <span>{t.titleHighlight}</span>
          </h1>

          <p>{t.description}</p>
        </div>

        <div className="my-health-header-icon">
          <HeartPulse size={36} />
        </div>
      </div>

      {saved && (
        <div className="health-success">
          <CheckCircle2 size={17} />
          {t.success}
        </div>
      )}

      {error && (
        <div className="health-success health-error" role="alert">
          {error}
        </div>
      )}

      <section className="health-profile-card">
        <div className="health-profile-left">
          <div className="health-avatar">
            <HeartPulse size={27} />
          </div>

          <div>
            <span className="health-small-label">{t.profile}</span>
            <h2>{t.personalInfo}</h2>
            <p>{loading ? t.loading : t.profileDescription}</p>
          </div>
        </div>

        {!isEditing ? (
          <button
            className="health-edit-btn"
            onClick={() => setIsEditing(true)}
            disabled={loading || !loaded}
          >
            <Edit3 size={15} />
            {t.edit}
          </button>
        ) : (
          <div className="health-edit-actions">
            <button
              className="health-cancel-btn"
              onClick={() => setIsEditing(false)}
            >
              <X size={15} />
              {t.cancel}
            </button>

            <button
              className="health-save-btn"
              onClick={handleSave}
              disabled={saving}
            >
              <Save size={15} />
              {saving ? t.saving : t.save}
            </button>
          </div>
        )}
      </section>

      <section className="health-section">
        <div className="health-section-title">
          <div>
            <span>{t.personalSection}</span>
            <h2>{t.basicDetails}</h2>
          </div>
        </div>

        <div className="health-details-grid">
          <HealthField
            label={t.age}
            value={healthData.age}
            editing={isEditing}
            onChange={(value) => updateValue("age", value)}
            suffix={t.years}
            t={t}
          />

          <HealthField
            label={t.gender}
            value={healthData.gender}
            editing={isEditing}
            type="select"
            options={genderOptions}
            onChange={(value) => updateValue("gender", value)}
            t={t}
          />

          <HealthField
            label={t.bloodGroup}
            value={healthData.bloodGroup}
            editing={isEditing}
            type="select"
            options={["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]}
            onChange={(value) => updateValue("bloodGroup", value)}
            t={t}
          />

          <HealthField
            label={t.height}
            value={healthData.height}
            editing={isEditing}
            onChange={(value) => updateValue("height", value)}
            suffix="cm"
            t={t}
          />

          <HealthField
            label={t.weight}
            value={healthData.weight}
            editing={isEditing}
            onChange={(value) => updateValue("weight", value)}
            suffix="kg"
            t={t}
          />
        </div>
      </section>

      <section className="health-section">
        <div className="health-section-title">
          <div>
            <span>{t.healthProfile}</span>
            <h2>{t.medicalSummary}</h2>
          </div>

          <a className="health-summary-edit" href="/health-profile">
            <Edit3 size={14} />
            {t.updateProfile}
          </a>
        </div>

        <div className="health-summary-grid">
          <HealthSummaryCard
            icon={ShieldCheck}
            title={t.bloodGroup}
            value={healthData.bloodGroup || t.notAdded}
          />

          <HealthSummaryCard
            icon={AlertCircle}
            title={t.allergies}
            value={
              healthData.allergies.length
                ? healthData.allergies.join(", ")
                : t.noneAdded
            }
          />

          <HealthSummaryCard
            icon={ClipboardList}
            title={t.medicalHistory}
            value={healthData.medicalHistory || t.notAdded}
          />

          <HealthSummaryCard
            icon={Pill}
            title={t.medications}
            value={healthData.medications || t.notAdded}
          />

          <HealthSummaryCard
            icon={UserRound}
            title={t.emergencyContact}
            value={
              [healthData.emergencyName, healthData.emergencyPhone]
                .filter(Boolean)
                .join(" · ") || t.notAdded
            }
          />
        </div>
      </section>

      <section className="health-section">
        <div className="health-section-title">
          <div>
            <span>{t.bodyMetrics}</span>
            <h2>{t.measurements}</h2>
          </div>
        </div>

        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-icon"><Weight size={21} /></div>
            <div>
              <span>{t.weight}</span>
              <strong>
                {healthData.weight || t.notAdded}
                {healthData.weight && <small> kg</small>}
              </strong>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon"><Ruler size={21} /></div>
            <div>
              <span>{t.height}</span>
              <strong>
                {healthData.height || t.notAdded}
                {healthData.height && <small> cm</small>}
              </strong>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-icon"><TrendingUp size={21} /></div>
            <div>
              <span>{t.bmi}</span>
              <strong>{bmi}</strong>
              <small className="bmi-status">{bmiStatus}</small>
            </div>
          </div>
        </div>
      </section>

      <div className="health-disclaimer">
        <AlertCircle size={17} />
        <p>{t.disclaimer}</p>
      </div>
    </div>
  );
}

function HealthField({
  label,
  value,
  editing,
  onChange,
  suffix,
  type = "text",
  options = [],
  t,
}) {
  return (
    <div className="health-field">
      <label>{label}</label>

      {editing ? (
        type === "select" ? (
          <select
            value={value}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value="">{t.select} {label.toLowerCase()}</option>

            {options.map((option) => {
              const optionValue =
                typeof option === "string" ? option : option.value;

              const optionLabel =
                typeof option === "string" ? option : option.label;

              return (
                <option key={optionValue} value={optionValue}>
                  {optionLabel}
                </option>
              );
            })}
          </select>
        ) : (
          <div className="field-input-wrapper">
            <input
              type="number"
              min="0"
              step="any"
              value={value}
              onChange={(event) => onChange(event.target.value)}
            />
            {suffix && <span>{suffix}</span>}
          </div>
        )
      ) : (
        <div className="health-read-value">
          <strong className={value ? "" : "health-value-empty"}>
            {value || t.notAdded}
          </strong>
          {suffix && <span>{suffix}</span>}
        </div>
      )}
    </div>
  );
}

function HealthSummaryCard({ icon: Icon, title, value }) {
  return (
    <article className="health-summary-card">
      <div className="health-summary-icon">
        <Icon size={18} />
      </div>
      <div>
        <h3>{title}</h3>
        <p>{value}</p>
      </div>
    </article>
  );
}

export default MyHealth;
