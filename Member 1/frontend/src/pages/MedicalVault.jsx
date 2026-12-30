import { useEffect, useMemo, useRef, useState } from "react";
import {
  Vault,
  Upload,
  FileText,
  File,
  Image,
  Download,
  Trash2,
  Search,
  ShieldCheck,
  CalendarDays,
  X,
  CheckCircle2,
  FolderOpen,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import {
  deleteVaultDocument,
  downloadVaultDocument,
  listVaultDocuments,
  uploadVaultDocument,
} from "../services/healthApi.js";
import "./MedicalVault.css";

const COPY = {
  en: {
    eyebrow: "MEDICAL VAULT",
    title: "Your Medical",
    titleHighlight: " Vault.",
    description: "Securely organize your medical reports, prescriptions and important health documents.",
    success: "Document added to your Medical Vault.",
    securityTitle: "Your health documents stay organized",
    securityText: "Use this vault to keep important medical documents together and easy to access.",
    totalDocuments: "Total Documents",
    pdfDocuments: "PDF Documents",
    images: "Images",
    storageUsed: "Storage Used",
    search: "Search medical documents...",
    upload: "Upload Document",
    yourDocuments: "YOUR DOCUMENTS",
    records: "Medical Records",
    files: "files",
    loading: "Loading your documents...",
    noDocuments: "No documents found",
    noDocumentsText: "Upload a medical document to get started.",
    download: "Download",
    delete: "Delete",
    uploadTitle: "Upload Document",
    chooseDocument: "Choose a document",
    supportedFiles: "PDF, JPG, PNG, WEBP, DOC or DOCX · Max 10 MB",
    browse: "Click here to browse files",
    uploading: "Uploading...",
    category: "Document Category",
    medicalDocument: "Medical Document",
    labReport: "Lab Report",
    prescription: "Prescription",
    doctorReport: "Doctor Report",
    scan: "Scan / Imaging",
    insurance: "Insurance Document",
    cancel: "Cancel",
    chooseFile: "Choose File",
    disclaimer: "Keep sensitive medical information protected. Documents are stored privately and linked to your signed-in account.",
    loadError: "Unable to load your documents.",
    uploadError: "Unable to upload this document.",
    deleteError: "Unable to delete this document.",
    downloadError: "Unable to download this document.",
  },

  hi: {
    eyebrow: "मेडिकल वॉल्ट",
    title: "आपका मेडिकल",
    titleHighlight: " वॉल्ट।",
    description: "अपनी मेडिकल रिपोर्ट्स, प्रिस्क्रिप्शन और ज़रूरी स्वास्थ्य दस्तावेज़ सुरक्षित रूप से व्यवस्थित रखें।",
    success: "डॉक्यूमेंट आपके मेडिकल वॉल्ट में जोड़ दिया गया है।",
    securityTitle: "आपके स्वास्थ्य दस्तावेज़ व्यवस्थित रहते हैं",
    securityText: "इस वॉल्ट में अपने सभी ज़रूरी मेडिकल दस्तावेज़ एक जगह सुरक्षित रखें।",
    totalDocuments: "कुल दस्तावेज़",
    pdfDocuments: "PDF दस्तावेज़",
    images: "इमेज",
    storageUsed: "इस्तेमाल की गई स्टोरेज",
    search: "मेडिकल दस्तावेज़ खोजें...",
    upload: "डॉक्यूमेंट अपलोड करें",
    yourDocuments: "आपके दस्तावेज़",
    records: "मेडिकल रिकॉर्ड्स",
    files: "फाइलें",
    loading: "आपके दस्तावेज़ लोड हो रहे हैं...",
    noDocuments: "कोई दस्तावेज़ नहीं मिला",
    noDocumentsText: "शुरू करने के लिए अपना मेडिकल डॉक्यूमेंट अपलोड करें।",
    download: "डाउनलोड करें",
    delete: "डिलीट करें",
    uploadTitle: "डॉक्यूमेंट अपलोड करें",
    chooseDocument: "डॉक्यूमेंट चुनें",
    supportedFiles: "PDF, JPG, PNG, WEBP, DOC या DOCX · अधिकतम 10 MB",
    uploading: "अपलोड हो रहा है...",
    browse: "फाइलें चुनने के लिए यहां क्लिक करें",
    category: "डॉक्यूमेंट की श्रेणी",
    medicalDocument: "मेडिकल डॉक्यूमेंट",
    labReport: "लैब रिपोर्ट",
    prescription: "प्रिस्क्रिप्शन",
    doctorReport: "डॉक्टर रिपोर्ट",
    scan: "स्कैन / इमेजिंग",
    insurance: "इंश्योरेंस डॉक्यूमेंट",
    cancel: "रद्द करें",
    chooseFile: "फाइल चुनें",
    disclaimer: "अपनी संवेदनशील मेडिकल जानकारी सुरक्षित रखें। आपके दस्तावेज़ निजी रूप से स्टोर होते हैं और आपके अकाउंट से जुड़े रहते हैं।",
    loadError: "आपके दस्तावेज़ लोड नहीं हो सके।",
    uploadError: "यह डॉक्यूमेंट अपलोड नहीं हो सका।",
    deleteError: "यह डॉक्यूमेंट डिलीट नहीं हो सका।",
    downloadError: "यह डॉक्यूमेंट डाउनलोड नहीं हो सका।",
  },

  hinglish: {
    eyebrow: "MEDICAL VAULT",
    title: "Aapka Medical",
    titleHighlight: " Vault.",
    description: "Apni medical reports, prescriptions aur important health documents ko safely organize karein.",
    success: "Document aapke Medical Vault mein add ho gaya hai.",
    securityTitle: "Aapke health documents organized rehte hain",
    securityText: "Is vault mein apne important medical documents ek jagah safely rakhein.",
    totalDocuments: "Total Documents",
    pdfDocuments: "PDF Documents",
    images: "Images",
    storageUsed: "Storage Used",
    search: "Medical documents search karein...",
    upload: "Document Upload Karein",
    yourDocuments: "YOUR DOCUMENTS",
    records: "Medical Records",
    files: "files",
    loading: "Aapke documents load ho rahe hain...",
    noDocuments: "Koi document nahi mila",
    noDocumentsText: "Shuru karne ke liye ek medical document upload karein.",
    download: "Download",
    delete: "Delete",
    uploadTitle: "Document Upload Karein",
    chooseDocument: "Document Choose Karein",
    supportedFiles: "PDF, JPG, PNG, WEBP, DOC ya DOCX · Max 10 MB",
    uploading: "Upload ho raha hai...",
    browse: "Files browse karne ke liye yahan click karein",
    category: "Document Category",
    medicalDocument: "Medical Document",
    labReport: "Lab Report",
    prescription: "Prescription",
    doctorReport: "Doctor Report",
    scan: "Scan / Imaging",
    insurance: "Insurance Document",
    cancel: "Cancel",
    chooseFile: "File Choose Karein",
    disclaimer: "Apni sensitive medical information ko protected rakhein. Documents privately store hote hain aur aapke signed-in account se linked rehte hain.",
    loadError: "Aapke documents load nahi ho paaye.",
    uploadError: "Yeh document upload nahi ho paaya.",
    deleteError: "Yeh document delete nahi ho paaya.",
    downloadError: "Yeh document download nahi ho paaya.",
  },
};

const CATEGORY_KEYS = {
  "Medical Document": "medicalDocument",
  "Lab Report": "labReport",
  Prescription: "prescription",
  "Doctor Report": "doctorReport",
  "Scan / Imaging": "scan",
  "Insurance Document": "insurance",
};

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formattedDate(value, language) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const locale =
    language === "hi" ? "hi-IN" :
    language === "hinglish" ? "en-IN" : "en-US";

  return date.toLocaleDateString(locale);
}

function MedicalVault() {
  const { language } = useLanguage();
  const t = COPY[language] || COPY.en;

  const fileInputRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [search, setSearch] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [category, setCategory] = useState("Medical Document");
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    listVaultDocuments()
      .then((documents) => {
        if (active) setFiles(documents);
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

  const openFilePicker = () => fileInputRef.current?.click();

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    setUploading(true);
    setError("");
    setUploadSuccess(false);

    try {
      const savedDocument = await uploadVaultDocument(file, category);
      setFiles((previous) => [savedDocument, ...previous]);
      setShowUpload(false);
      setUploadSuccess(true);
      window.setTimeout(() => setUploadSuccess(false), 2500);
    } catch (requestError) {
      setError(requestError.message || t.uploadError);
    } finally {
      setUploading(false);
    }
  };

  const deleteFile = async (id) => {
    setError("");

    try {
      await deleteVaultDocument(id);
      setFiles((previous) => previous.filter((file) => file.id !== id));
    } catch (requestError) {
      setError(requestError.message || t.deleteError);
    }
  };

  const downloadFile = async (file) => {
    setError("");

    try {
      const blob = await downloadVaultDocument(file.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.message || t.downloadError);
    }
  };

  const filteredFiles = useMemo(
    () =>
      files.filter((file) =>
        file.name.toLowerCase().includes(search.toLowerCase())
      ),
    [files, search]
  );

  const pdfCount = files.filter(
    (file) => file.file_type === "PDF"
  ).length;

  const imageCount = files.filter((file) =>
    ["JPG", "JPEG", "PNG", "WEBP"].includes(file.file_type)
  ).length;

  const totalSize =
    files.reduce((total, file) => total + file.size_bytes, 0) /
    (1024 * 1024);

  return (
    <div className="vault-page">
      <div className="vault-header">
        <div>
          <div className="vault-eyebrow">
            <Vault size={14} />
            {t.eyebrow}
          </div>

          <h1>
            {t.title}
            <span>{t.titleHighlight}</span>
          </h1>

          <p>{t.description}</p>
        </div>

        <div className="vault-header-icon">
          <Vault size={35} />
        </div>
      </div>

      {uploadSuccess && (
        <div className="vault-success">
          <CheckCircle2 size={16} />
          {t.success}
        </div>
      )}

      {error && (
        <div className="vault-success vault-error" role="alert">
          {error}
        </div>
      )}

      <div className="vault-security">
        <div className="security-icon">
          <ShieldCheck size={21} />
        </div>

        <div>
          <strong>{t.securityTitle}</strong>
          <p>{t.securityText}</p>
        </div>
      </div>

      <div className="vault-stats">
        <div className="vault-stat">
          <div className="vault-stat-icon"><FolderOpen size={18} /></div>
          <div><span>{t.totalDocuments}</span><strong>{files.length}</strong></div>
        </div>

        <div className="vault-stat">
          <div className="vault-stat-icon"><FileText size={18} /></div>
          <div><span>{t.pdfDocuments}</span><strong>{pdfCount}</strong></div>
        </div>

        <div className="vault-stat">
          <div className="vault-stat-icon"><Image size={18} /></div>
          <div><span>{t.images}</span><strong>{imageCount}</strong></div>
        </div>

        <div className="vault-stat">
          <div className="vault-stat-icon"><Vault size={18} /></div>
          <div><span>{t.storageUsed}</span><strong>{totalSize.toFixed(1)} MB</strong></div>
        </div>
      </div>

      <section className="vault-section">
        <div className="vault-toolbar">
          <div className="vault-search">
            <Search size={16} />
            <input
              type="text"
              placeholder={t.search}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <button
            className="vault-upload-btn"
            onClick={() => setShowUpload(true)}
          >
            <Upload size={16} />
            {t.upload}
          </button>
        </div>

        <div className="vault-section-title">
          <div>
            <span>{t.yourDocuments}</span>
            <h2>{t.records}</h2>
          </div>
          <span className="vault-count">
            {filteredFiles.length} {t.files}
          </span>
        </div>

        {loading ? (
          <p role="status">{t.loading}</p>
        ) : filteredFiles.length > 0 ? (
          <div className="documents-list">
            {filteredFiles.map((file) => (
              <div className="document-card" key={file.id}>
                <div className="document-icon">
                  {file.file_type === "PDF" ? (
                    <FileText size={23} />
                  ) : ["JPG", "JPEG", "PNG", "WEBP"].includes(file.file_type) ? (
                    <Image size={23} />
                  ) : (
                    <File size={23} />
                  )}
                </div>

                <div className="document-info">
                  <h3>{file.name}</h3>

                  <div className="document-meta">
                    <span>
                      {t[CATEGORY_KEYS[file.category]] || file.category}
                    </span>
                    <span>•</span>
                    <span>{formatFileSize(file.size_bytes)}</span>
                    <span>•</span>
                    <span>
                      <CalendarDays size={11} />
                      {formattedDate(file.created_at, language)}
                    </span>
                  </div>
                </div>

                <div className="document-actions">
                  <button
                    title={t.download}
                    aria-label={`${t.download} ${file.name}`}
                    onClick={() => downloadFile(file)}
                  >
                    <Download size={16} />
                  </button>

                  <button
                    className="delete-document"
                    title={t.delete}
                    aria-label={`${t.delete} ${file.name}`}
                    onClick={() => deleteFile(file.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="vault-empty">
            <div><FolderOpen size={28} /></div>
            <h3>{t.noDocuments}</h3>
            <p>{t.noDocumentsText}</p>
            <button onClick={() => setShowUpload(true)}>
              <Upload size={15} />
              {t.upload}
            </button>
          </div>
        )}
      </section>

      {showUpload && (
        <div className="vault-modal-overlay">
          <div className="vault-modal">
            <div className="vault-modal-header">
              <div>
                <span>{t.eyebrow}</span>
                <h2>{t.uploadTitle}</h2>
              </div>

              <button
                className="vault-close"
                onClick={() => setShowUpload(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="upload-drop-area" onClick={openFilePicker}>
              <div className="upload-icon"><Upload size={25} /></div>
              <h3>{t.chooseDocument}</h3>
              <p>{t.supportedFiles}</p>
              <span>
                {uploading ? t.uploading : t.browse}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
              className="hidden-file-input"
              onChange={handleFileSelect}
              disabled={uploading}
            />

            <div className="category-field">
              <label>{t.category}</label>

              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                disabled={uploading}
              >
                <option value="Medical Document">{t.medicalDocument}</option>
                <option value="Lab Report">{t.labReport}</option>
                <option value="Prescription">{t.prescription}</option>
                <option value="Doctor Report">{t.doctorReport}</option>
                <option value="Scan / Imaging">{t.scan}</option>
                <option value="Insurance Document">{t.insurance}</option>
              </select>
            </div>

            {error && <p role="alert">{error}</p>}

            <div className="vault-modal-actions">
              <button
                className="vault-cancel"
                onClick={() => setShowUpload(false)}
                disabled={uploading}
              >
                {t.cancel}
              </button>

              <button
                className="vault-browse"
                onClick={openFilePicker}
                disabled={uploading}
              >
                <Upload size={15} />
                {uploading ? t.uploading : t.chooseFile}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="vault-disclaimer">
        <ShieldCheck size={17} />
        <p>{t.disclaimer}</p>
      </div>
    </div>
  );
}

export default MedicalVault;
