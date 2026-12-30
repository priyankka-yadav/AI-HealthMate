import { useState } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  ShieldCheck,
  Pencil,
  Save,
  X,
  Camera,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

import "./Profile.css";

const COPY = {
  en: {
    eyebrow: "MY PROFILE",
    title: "Your Health,",
    titleHighlight: " Your Profile.",
    description: "Manage your personal information and healthcare account details.",
    success: "Profile updated successfully.",
    healthAccount: "Health Account",
    active: "Active Account",
    dobNotAdded: "DOB not added",
    personalInfo: "PERSONAL INFORMATION",
    accountDetails: "Account Details",
    edit: "Edit Profile",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving...",
    fullName: "Full Name",
    email: "Email Address",
    phone: "Phone Number",
    city: "City",
    dob: "Date of Birth",
    gender: "Gender",
    bloodGroup: "Blood Group",
    notAdded: "Not added",
    selectBlood: "Select blood group",
    preferNot: "Prefer not to say",
    male: "Male",
    female: "Female",
    other: "Other",
    privacyTitle: "Your information matters",
    privacyText: "Keep your profile information accurate so your healthcare features can provide more relevant experiences.",
    saveError: "Unable to update your profile.",
  },

  hi: {
    eyebrow: "मेरी प्रोफाइल",
    title: "आपका स्वास्थ्य,",
    titleHighlight: " आपकी प्रोफाइल।",
    description: "अपनी व्यक्तिगत जानकारी और हेल्थकेयर अकाउंट की जानकारी मैनेज करें।",
    success: "प्रोफाइल सफलतापूर्वक अपडेट हो गई।",
    healthAccount: "हेल्थ अकाउंट",
    active: "एक्टिव अकाउंट",
    dobNotAdded: "जन्मतिथि नहीं जोड़ी गई",
    personalInfo: "व्यक्तिगत जानकारी",
    accountDetails: "अकाउंट की जानकारी",
    edit: "प्रोफाइल एडिट करें",
    cancel: "रद्द करें",
    save: "सेव करें",
    saving: "सेव हो रहा है...",
    fullName: "पूरा नाम",
    email: "ईमेल एड्रेस",
    phone: "फोन नंबर",
    city: "शहर",
    dob: "जन्मतिथि",
    gender: "लिंग",
    bloodGroup: "ब्लड ग्रुप",
    notAdded: "नहीं जोड़ा गया",
    selectBlood: "ब्लड ग्रुप चुनें",
    preferNot: "बताना नहीं चाहते",
    male: "पुरुष",
    female: "महिला",
    other: "अन्य",
    privacyTitle: "आपकी जानकारी महत्वपूर्ण है",
    privacyText: "अपनी प्रोफाइल की जानकारी सही और अपडेट रखें ताकि हेल्थकेयर फीचर्स आपको बेहतर अनुभव दे सकें।",
    saveError: "आपकी प्रोफाइल अपडेट नहीं हो सकी।",
  },

  hinglish: {
    eyebrow: "MY PROFILE",
    title: "Aapki Health,",
    titleHighlight: " Aapki Profile.",
    description: "Apni personal information aur healthcare account details manage karein.",
    success: "Profile successfully update ho gayi.",
    healthAccount: "Health Account",
    active: "Active Account",
    dobNotAdded: "DOB add nahi ki gayi",
    personalInfo: "PERSONAL INFORMATION",
    accountDetails: "Account Details",
    edit: "Edit Profile",
    cancel: "Cancel",
    save: "Save Karein",
    saving: "Save ho raha hai...",
    fullName: "Full Name",
    email: "Email Address",
    phone: "Phone Number",
    city: "City",
    dob: "Date of Birth",
    gender: "Gender",
    bloodGroup: "Blood Group",
    notAdded: "Add nahi kiya gaya",
    selectBlood: "Blood group select karein",
    preferNot: "Prefer not to say",
    male: "Male",
    female: "Female",
    other: "Other",
    privacyTitle: "Aapki information important hai",
    privacyText: "Apni profile information accurate aur updated rakhein, taaki healthcare features aapko better experience de sakein.",
    saveError: "Aapki profile update nahi ho paayi.",
  },
};

function profileFromUser(user, t) {
  return {
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    city: user?.city || "",
    dateOfBirth: user?.date_of_birth || "",
    gender: user?.gender || "Prefer not to say",
    bloodGroup: user?.blood_group || "Not Added",
  };
}

function Profile() {
  const { user, updateProfile } = useAuth();
  const { language } = useLanguage();
  const t = COPY[language] || COPY.en;

  const profile = profileFromUser(user, t);

  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [tempProfile, setTempProfile] = useState(profile);

  const genderLabels = {
    "Prefer not to say": t.preferNot,
    Male: t.male,
    Female: t.female,
    Other: t.other,
  };

  const startEditing = () => {
    setTempProfile(profile);
    setEditing(true);
    setSaved(false);
    setSaveError("");
  };

  const cancelEditing = () => {
    setTempProfile(profile);
    setEditing(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setTempProfile((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const saveProfile = async () => {
    setSaving(true);
    setSaveError("");

    try {
      const updatedUser = await updateProfile({
        name: tempProfile.name.trim(),
        email: tempProfile.email.trim(),
        phone: tempProfile.phone.trim() || null,
        city: tempProfile.city.trim() || null,
        date_of_birth: tempProfile.dateOfBirth || null,
        gender: tempProfile.gender || null,
        blood_group:
          tempProfile.bloodGroup === "Not Added"
            ? null
            : tempProfile.bloodGroup || null,
      });

      const nextProfile = profileFromUser(updatedUser, t);

      setTempProfile(nextProfile);
      setEditing(false);
      setSaved(true);

      setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      setSaveError(error.message || t.saveError);
    } finally {
      setSaving(false);
    }
  };

  const initials =
    profile.name && profile.name !== "Your Name"
      ? profile.name
          .split(" ")
          .map((word) => word[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()
      : "YN";

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div>
          <div className="profile-eyebrow">
            <User size={14} />
            {t.eyebrow}
          </div>

          <h1>
            {t.title}
            <span>{t.titleHighlight}</span>
          </h1>

          <p>{t.description}</p>
        </div>

        <div className="profile-header-icon">
          <User size={32} />
        </div>
      </div>

      {saved && (
        <div className="profile-success">
          <CheckCircle2 size={16} />
          {t.success}
        </div>
      )}

      {saveError && (
        <div className="profile-error" role="alert">
          {saveError}
        </div>
      )}

      <div className="profile-layout">
        <div className="profile-card profile-main-card">
          <div className="profile-cover"></div>

          <div className="profile-avatar-wrapper">
            <div className="profile-avatar">{initials}</div>

            {editing && (
              <button className="avatar-camera">
                <Camera size={14} />
              </button>
            )}
          </div>

          <div className="profile-identity">
            <h2>{profile.name}</h2>
            <p>{profile.email}</p>

            <span className="profile-status">
              <span></span>
              {t.active}
            </span>
          </div>

          <div className="profile-divider"></div>

          <div className="profile-mini-info">
            <div>
              <ShieldCheck size={16} />
              <span>{t.healthAccount}</span>
            </div>

            <div>
              <CalendarDays size={16} />
              <span>
                {profile.dateOfBirth || t.dobNotAdded}
              </span>
            </div>
          </div>
        </div>

        <div className="profile-card profile-details-card">
          <div className="profile-card-heading">
            <div>
              <span>{t.personalInfo}</span>
              <h2>{t.accountDetails}</h2>
            </div>

            {!editing ? (
              <button
                className="profile-edit-btn"
                onClick={startEditing}
              >
                <Pencil size={14} />
                {t.edit}
              </button>
            ) : (
              <div className="profile-edit-actions">
                <button
                  className="profile-cancel-btn"
                  onClick={cancelEditing}
                >
                  <X size={14} />
                  {t.cancel}
                </button>

                <button
                  className="profile-save-btn"
                  onClick={saveProfile}
                  disabled={saving}
                >
                  <Save size={14} />
                  {saving ? t.saving : t.save}
                </button>
              </div>
            )}
          </div>

          <div className="profile-fields">
            <ProfileField
              icon={<User size={17} />}
              label={t.fullName}
              name="name"
              value={editing ? tempProfile.name : profile.name}
              editing={editing}
              onChange={handleChange}
            />

            <ProfileField
              icon={<Mail size={17} />}
              label={t.email}
              name="email"
              type="email"
              value={editing ? tempProfile.email : profile.email}
              editing={editing}
              onChange={handleChange}
            />

            <ProfileField
              icon={<Phone size={17} />}
              label={t.phone}
              name="phone"
              value={
                editing
                  ? tempProfile.phone
                  : profile.phone || t.notAdded
              }
              editing={editing}
              onChange={handleChange}
            />

            <ProfileField
              icon={<MapPin size={17} />}
              label={t.city}
              name="city"
              value={
                editing
                  ? tempProfile.city
                  : profile.city || t.notAdded
              }
              editing={editing}
              onChange={handleChange}
            />

            <div className="profile-field">
              <div className="field-icon">
                <CalendarDays size={17} />
              </div>

              <div className="field-content">
                <label>{t.dob}</label>

                {editing ? (
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={tempProfile.dateOfBirth}
                    onChange={handleChange}
                  />
                ) : (
                  <p>{profile.dateOfBirth || t.notAdded}</p>
                )}
              </div>
            </div>

            <div className="profile-field">
              <div className="field-icon">
                <User size={17} />
              </div>

              <div className="field-content">
                <label>{t.gender}</label>

                {editing ? (
                  <select
                    name="gender"
                    value={tempProfile.gender}
                    onChange={handleChange}
                  >
                    <option value="Prefer not to say">{t.preferNot}</option>
                    <option value="Male">{t.male}</option>
                    <option value="Female">{t.female}</option>
                    <option value="Other">{t.other}</option>
                  </select>
                ) : (
                  <p>{genderLabels[profile.gender] || profile.gender}</p>
                )}
              </div>
            </div>

            <div className="profile-field">
              <div className="field-icon blood-icon">
                <span>+</span>
              </div>

              <div className="field-content">
                <label>{t.bloodGroup}</label>

                {editing ? (
                  <select
                    name="bloodGroup"
                    value={tempProfile.bloodGroup}
                    onChange={handleChange}
                  >
                    <option value="">{t.selectBlood}</option>
                    <option value="Not Added">{t.notAdded}</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                ) : (
                  <p>
                    {profile.bloodGroup === "Not Added"
                      ? t.notAdded
                      : profile.bloodGroup}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="profile-privacy">
        <div className="privacy-icon">
          <ShieldCheck size={20} />
        </div>

        <div>
          <strong>{t.privacyTitle}</strong>
          <p>{t.privacyText}</p>
        </div>
      </div>
    </div>
  );
}

function ProfileField({
  icon,
  label,
  name,
  value,
  editing,
  onChange,
  type = "text",
}) {
  return (
    <div className="profile-field">
      <div className="field-icon">{icon}</div>

      <div className="field-content">
        <label>{label}</label>

        {editing ? (
          <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
          />
        ) : (
          <p>{value}</p>
        )}
      </div>
    </div>
  );
}

export default Profile;