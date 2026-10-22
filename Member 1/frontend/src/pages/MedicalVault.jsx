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
import {
  deleteVaultDocument,
  downloadVaultDocument,
  listVaultDocuments,
  uploadVaultDocument,
} from "../services/healthApi.js";
import "./MedicalVault.css";

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formattedDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
}

function MedicalVault() {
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
      .then((documents) => { if (active) setFiles(documents); })
      .catch((requestError) => { if (active) setError(requestError.message || "Unable to load your documents."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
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
      setError(requestError.message || "Unable to upload this document.");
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
      setError(requestError.message || "Unable to delete this document.");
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
      setError(requestError.message || "Unable to download this document.");
    }
  };

  const filteredFiles = useMemo(() => files.filter((file) =>
    file.name.toLowerCase().includes(search.toLowerCase())
  ), [files, search]);
  const pdfCount = files.filter((file) => file.file_type === "PDF").length;
  const imageCount = files.filter((file) => ["JPG", "JPEG", "PNG", "WEBP"].includes(file.file_type)).length;
  const totalSize = files.reduce((total, file) => total + file.size_bytes, 0) / (1024 * 1024);

  return (
    <div className="vault-page">
      <div className="vault-header">
        <div>
          <div className="vault-eyebrow"><Vault size={14} />MEDICAL VAULT</div>
          <h1>Your Medical<span> Vault.</span></h1>
          <p>Securely organize your medical reports, prescriptions and important health documents.</p>
        </div>
        <div className="vault-header-icon"><Vault size={35} /></div>
      </div>

      {uploadSuccess && <div className="vault-success"><CheckCircle2 size={16} />Document added to your Medical Vault.</div>}
      {error && <div className="vault-success vault-error" role="alert">{error}</div>}

      <div className="vault-security">
        <div className="security-icon"><ShieldCheck size={21} /></div>
        <div><strong>Your health documents stay organized</strong><p>Use this vault to keep important medical documents together and easy to access.</p></div>
      </div>

      <div className="vault-stats">
        <div className="vault-stat"><div className="vault-stat-icon"><FolderOpen size={18} /></div><div><span>Total Documents</span><strong>{files.length}</strong></div></div>
        <div className="vault-stat"><div className="vault-stat-icon"><FileText size={18} /></div><div><span>PDF Documents</span><strong>{pdfCount}</strong></div></div>
        <div className="vault-stat"><div className="vault-stat-icon"><Image size={18} /></div><div><span>Images</span><strong>{imageCount}</strong></div></div>
        <div className="vault-stat"><div className="vault-stat-icon"><Vault size={18} /></div><div><span>Storage Used</span><strong>{totalSize.toFixed(1)} MB</strong></div></div>
      </div>

      <section className="vault-section">
        <div className="vault-toolbar">
          <div className="vault-search"><Search size={16} /><input type="text" placeholder="Search medical documents..." value={search} onChange={(event) => setSearch(event.target.value)} /></div>
          <button className="vault-upload-btn" onClick={() => setShowUpload(true)}><Upload size={16} />Upload Document</button>
        </div>

        <div className="vault-section-title"><div><span>YOUR DOCUMENTS</span><h2>Medical Records</h2></div><span className="vault-count">{filteredFiles.length} files</span></div>

        {loading ? <p role="status">Loading your documents...</p> : filteredFiles.length > 0 ? (
          <div className="documents-list">
            {filteredFiles.map((file) => (
              <div className="document-card" key={file.id}>
                <div className="document-icon">{file.file_type === "PDF" ? <FileText size={23} /> : ["JPG", "JPEG", "PNG", "WEBP"].includes(file.file_type) ? <Image size={23} /> : <File size={23} />}</div>
                <div className="document-info">
                  <h3>{file.name}</h3>
                  <div className="document-meta"><span>{file.category}</span><span>•</span><span>{formatFileSize(file.size_bytes)}</span><span>•</span><span><CalendarDays size={11} />{formattedDate(file.created_at)}</span></div>
                </div>
                <div className="document-actions">
                  <button title="Download" aria-label={`Download ${file.name}`} onClick={() => downloadFile(file)}><Download size={16} /></button>
                  <button className="delete-document" title="Delete" aria-label={`Delete ${file.name}`} onClick={() => deleteFile(file.id)}><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="vault-empty"><div><FolderOpen size={28} /></div><h3>No documents found</h3><p>Upload a medical document to get started.</p><button onClick={() => setShowUpload(true)}><Upload size={15} />Upload Document</button></div>
        )}
      </section>

      {showUpload && (
        <div className="vault-modal-overlay">
          <div className="vault-modal">
            <div className="vault-modal-header"><div><span>MEDICAL VAULT</span><h2>Upload Document</h2></div><button className="vault-close" onClick={() => setShowUpload(false)}><X size={18} /></button></div>
            <div className="upload-drop-area" onClick={openFilePicker}><div className="upload-icon"><Upload size={25} /></div><h3>Choose a document</h3><p>PDF, JPG, PNG, WEBP, DOC or DOCX · Max 10 MB</p><span>{uploading ? "Uploading..." : "Click here to browse files"}</span></div>
            <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" className="hidden-file-input" onChange={handleFileSelect} disabled={uploading} />
            <div className="category-field"><label>Document Category</label><select value={category} onChange={(event) => setCategory(event.target.value)} disabled={uploading}><option>Medical Document</option><option>Lab Report</option><option>Prescription</option><option>Doctor Report</option><option>Scan / Imaging</option><option>Insurance Document</option></select></div>
            {error && <p role="alert">{error}</p>}
            <div className="vault-modal-actions"><button className="vault-cancel" onClick={() => setShowUpload(false)} disabled={uploading}>Cancel</button><button className="vault-browse" onClick={openFilePicker} disabled={uploading}><Upload size={15} />{uploading ? "Uploading..." : "Choose File"}</button></div>
          </div>
        </div>
      )}

      <div className="vault-disclaimer"><ShieldCheck size={17} /><p>Keep sensitive medical information protected. Documents are stored privately and linked to your signed-in account.</p></div>
    </div>
  );
}

export default MedicalVault;
