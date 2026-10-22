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
import "./MyHealth.css";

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
  const [isEditing, setIsEditing] = useState(false);
  const [healthData, setHealthData] = useState({
    age: "", gender: "", bloodGroup: "", height: "", weight: "",
    allergies: [], medicalHistory: "", medications: "",
    emergencyName: "", emergencyPhone: "",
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
        if (active) setError(requestError.message || "Unable to load your health information.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const updateValue = (field, value) => {
    setSaved(false);
    setHealthData((previous) => ({ ...previous, [field]: value }));
  };

  const bmi = useMemo(() => {
    const height = Number(healthData.height);
    const weight = Number(healthData.weight);
    if (!Number.isFinite(height) || !Number.isFinite(weight) || height <= 0 || weight <= 0) {
      return "Not available";
    }
    return (weight / ((height / 100) ** 2)).toFixed(1);
  }, [healthData.height, healthData.weight]);

  const bmiStatus = useMemo(() => {
    const value = Number(bmi);
    if (!Number.isFinite(value) || value <= 0) return "Add height and weight to calculate";
    if (value < 18.5) return "Below normal range";
    if (value < 25) return "Normal range";
    if (value < 30) return "Above normal range";
    return "High range";
  }, [bmi]);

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
      setError(requestError.message || "Unable to save your health information.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="my-health-page">
      <div className="my-health-header">
        <div>
          <div className="my-health-eyebrow"><HeartPulse size={14} />MY HEALTH</div>
          <h1>Your Health,<span> Your Data.</span></h1>
          <p>Keep your important health information organized and easily accessible in one place.</p>
        </div>
        <div className="my-health-header-icon"><HeartPulse size={36} /></div>
      </div>

      {saved && <div className="health-success"><CheckCircle2 size={17} />Health information saved successfully.</div>}
      {error && <div className="health-success health-error" role="alert">{error}</div>}

      <section className="health-profile-card">
        <div className="health-profile-left">
          <div className="health-avatar"><HeartPulse size={27} /></div>
          <div>
            <span className="health-small-label">HEALTH PROFILE</span>
            <h2>Personal Health Information</h2>
            <p>{loading ? "Loading your saved information..." : "Keep your information updated for better health tracking."}</p>
          </div>
        </div>
        {!isEditing ? (
          <button className="health-edit-btn" onClick={() => setIsEditing(true)} disabled={loading || !loaded}>
            <Edit3 size={15} />Edit Health
          </button>
        ) : (
          <div className="health-edit-actions">
            <button className="health-cancel-btn" onClick={() => setIsEditing(false)}><X size={15} />Cancel</button>
            <button className="health-save-btn" onClick={handleSave} disabled={saving}>
              <Save size={15} />{saving ? "Saving..." : "Save"}
            </button>
          </div>
        )}
      </section>

      <section className="health-section">
        <div className="health-section-title"><div><span>PERSONAL INFORMATION</span><h2>Basic Health Details</h2></div></div>
        <div className="health-details-grid">
          <HealthField label="Age" value={healthData.age} editing={isEditing} onChange={(value) => updateValue("age", value)} suffix="years" />
          <HealthField label="Gender" value={healthData.gender} editing={isEditing} type="select" options={["Male", "Female", "Other", "Prefer not to say"]} onChange={(value) => updateValue("gender", value)} />
          <HealthField label="Blood Group" value={healthData.bloodGroup} editing={isEditing} type="select" options={["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]} onChange={(value) => updateValue("bloodGroup", value)} />
          <HealthField label="Height" value={healthData.height} editing={isEditing} onChange={(value) => updateValue("height", value)} suffix="cm" />
          <HealthField label="Weight" value={healthData.weight} editing={isEditing} onChange={(value) => updateValue("weight", value)} suffix="kg" />
        </div>
      </section>

      <section className="health-section">
        <div className="health-section-title">
          <div><span>YOUR HEALTH PROFILE</span><h2>Medical Summary</h2></div>
          <a className="health-summary-edit" href="/health-profile"><Edit3 size={14} />Update profile</a>
        </div>
        <div className="health-summary-grid">
          <HealthSummaryCard icon={ShieldCheck} title="Blood Group" value={healthData.bloodGroup || "Not added"} />
          <HealthSummaryCard icon={AlertCircle} title="Allergies" value={healthData.allergies.length ? healthData.allergies.join(", ") : "None added"} />
          <HealthSummaryCard icon={ClipboardList} title="Medical History" value={healthData.medicalHistory || "Not added"} />
          <HealthSummaryCard icon={Pill} title="Medications" value={healthData.medications || "Not added"} />
          <HealthSummaryCard icon={UserRound} title="Emergency Contact" value={[healthData.emergencyName, healthData.emergencyPhone].filter(Boolean).join(" · ") || "Not added"} />
        </div>
      </section>

      <section className="health-section">
        <div className="health-section-title"><div><span>BODY METRICS</span><h2>Body Measurements</h2></div></div>
        <div className="metrics-grid">
          <div className="metric-card"><div className="metric-icon"><Weight size={21} /></div><div><span>Weight</span><strong>{healthData.weight || "Not added"}{healthData.weight && <small> kg</small>}</strong></div></div>
          <div className="metric-card"><div className="metric-icon"><Ruler size={21} /></div><div><span>Height</span><strong>{healthData.height || "Not added"}{healthData.height && <small> cm</small>}</strong></div></div>
          <div className="metric-card"><div className="metric-icon"><TrendingUp size={21} /></div><div><span>BMI</span><strong>{bmi}</strong><small className="bmi-status">{bmiStatus}</small></div></div>
        </div>
      </section>

      <div className="health-disclaimer"><AlertCircle size={17} /><p>Your saved health profile is for personal reference. It should not be used as a substitute for professional medical diagnosis or treatment.</p></div>
    </div>
  );
}

function HealthField({ label, value, editing, onChange, suffix, type = "text", options = [] }) {
  return (
    <div className="health-field">
      <label>{label}</label>
      {editing ? (
        type === "select" ? (
          <select value={value} onChange={(event) => onChange(event.target.value)}>
            <option value="">Select {label.toLowerCase()}</option>
            {options.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        ) : (
          <div className="field-input-wrapper">
            <input type="number" min="0" step="any" value={value} onChange={(event) => onChange(event.target.value)} />
            {suffix && <span>{suffix}</span>}
          </div>
        )
      ) : (
        <div className="health-read-value">
          <strong className={value ? "" : "health-value-empty"}>{value || "Not added"}</strong>
          {suffix && <span>{suffix}</span>}
        </div>
      )}
    </div>
  );
}

function HealthSummaryCard({ icon: Icon, title, value }) {
  return <article className="health-summary-card"><div className="health-summary-icon"><Icon size={18} /></div><div><h3>{title}</h3><p>{value}</p></div></article>;
}

export default MyHealth;
