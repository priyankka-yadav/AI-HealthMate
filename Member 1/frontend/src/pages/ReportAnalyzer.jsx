import { useEffect, useRef, useState } from "react";
import {
  Activity, AlertCircle, CheckCircle2, Droplets, FileCheck2, FileText,
  HeartPulse, Loader2, Search, Upload, X,
} from "lucide-react";

import { useLanguage } from "../i18n/LanguageContext.jsx";
import { analyzeReportFile, analyzeReportText } from "../services/reportAnalyzerApi.js";
import "./ReportAnalyzer.css";

const SUPPORTED_EXTENSIONS = new Set(["pdf", "png", "jpg", "jpeg", "webp"]);

const COPY = {
  English: {
    eyebrow: "SMART MEDICAL REPORT ANALYZER", titleA: "Report", titleB: "Analyzer",
    intro: "Analyze a medical PDF, image, or pasted report text with Member 3’s local extraction and reference-range pipeline.",
    step1: "STEP 01", uploadEnter: "Upload or enter medical report", upload: "Click to upload a PDF or photo",
    formats: "Supported formats: PDF, JPG, PNG, WEBP", max: "Maximum file size: 10 MB",
    language: "Explanation language", imageNotice: "Image OCR runs locally through Member 3’s EasyOCR pipeline. Scanned PDFs are not OCRed; upload a scanned page as an image.",
    pdfNotice: "PDF text extraction and analysis run locally in the project service.",
    noParameters: "The report was read, but no supported medical parameters were recognized.",
    chooseFile: "Choose a supported report file first.", emptyText: "Type or paste report text in Hindi, Hinglish, or English first.",
    fileAnalyze: "Analyze uploaded report", textLabel: "Report text", languageHint: "Hindi / Hinglish / English",
    placeholder: "Type or paste report text here...", textAnalyze: "Analyze report text",
    loading: "Analyzing report locally…", loadingDetail: "Extracting parameters, checking report ranges, and preparing explanations",
    loadingFileDetail: "Reading report text or recognizing image text, then checking values and preparing explanations",
    step2: "STEP 02", values: "Detected Medical Values", step3: "STEP 03", explanations: "Report Analysis and Explanations",
    normal: "Normal", high: "High", low: "Low",
    statusUnavailable: "Status unavailable", rangeUnavailable: "Reference range unavailable in report",
    below: "Below", above: "Above", value: "Value", reference: "Reference", unitUnavailable: "Unit not listed",
    medicalNote: "Analysis and explanations come from Member 3’s report analyzer. This is educational support, not a diagnosis. Reference ranges are read from the uploaded report when available.",
    maxError: "Maximum file size is 10 MB.", formatError: "Please upload a PDF, PNG, JPG, JPEG, or WEBP report.",
    emptyService: "The report text is empty.", languageError: "Language must be English, Hindi, or Hinglish.",
    invalidResponse: "The report analysis service returned an invalid response.", couldNotAnalyze: "The report could not be analyzed.",
    unreachable: "Cannot reach the local report analyzer. Start the Member 3 report API and try again.",
    dependency: "A report analysis dependency is missing. Install Member 3/report_analyzer/requirements.txt into the project venv.",
    unsupported: "Supported report formats are PDF, PNG, JPG, JPEG, and WEBP.", emptyUpload: "The uploaded report is empty.",
    noPdfText: "No selectable text was found in this PDF. The existing PDF pipeline does not OCR scanned PDFs; upload a page as an image for OCR.",
    noOcr: "OCR did not find readable text in this image. Try a clearer image.",
    processError: "Unable to process this report. Confirm the file is valid and try a clearer or text-based report.",
    resultsLanguage: (l) => `Results are in ${l}. Change the language and analyze again to update them.`,
  },

  Hindi: {
    eyebrow: "स्मार्ट मेडिकल रिपोर्ट विश्लेषक", titleA: "रिपोर्ट", titleB: "विश्लेषक",
    intro: "Member 3 की स्थानीय टेक्स्ट निष्कर्षण और संदर्भ-सीमा प्रक्रिया से मेडिकल PDF, तस्वीर या रिपोर्ट टेक्स्ट का विश्लेषण करें।",
    step1: "चरण 01", uploadEnter: "मेडिकल रिपोर्ट अपलोड करें या दर्ज करें", upload: "PDF या तस्वीर अपलोड करने के लिए क्लिक करें",
    formats: "समर्थित फ़ॉर्मेट: PDF, JPG, PNG, WEBP", max: "अधिकतम फ़ाइल आकार: 10 MB",
    language: "व्याख्या की भाषा", imageNotice: "तस्वीर का OCR Member 3 की EasyOCR प्रक्रिया से स्थानीय रूप से चलता है। स्कैन की गई PDF पर OCR नहीं होता; स्कैन किए पेज को तस्वीर के रूप में अपलोड करें।",
    pdfNotice: "PDF से टेक्स्ट निकालना और विश्लेषण करना प्रोजेक्ट सेवा में स्थानीय रूप से होता है।",
    noParameters: "रिपोर्ट पढ़ी गई, लेकिन कोई समर्थित मेडिकल पैरामीटर नहीं मिला।",
    chooseFile: "पहले समर्थित रिपोर्ट फ़ाइल चुनें।", emptyText: "पहले हिंदी, Hinglish या English में रिपोर्ट टेक्स्ट लिखें या पेस्ट करें।",
    fileAnalyze: "अपलोड की गई रिपोर्ट का विश्लेषण करें", textLabel: "रिपोर्ट टेक्स्ट", languageHint: "हिंदी / Hinglish / English",
    placeholder: "रिपोर्ट टेक्स्ट यहाँ लिखें या पेस्ट करें...", textAnalyze: "रिपोर्ट टेक्स्ट का विश्लेषण करें",
    loading: "रिपोर्ट का स्थानीय विश्लेषण हो रहा है…", loadingDetail: "पैरामीटर निकाले जा रहे हैं, रिपोर्ट की सीमाएँ जाँची जा रही हैं और व्याख्याएँ तैयार हो रही हैं",
    loadingFileDetail: "रिपोर्ट का टेक्स्ट पढ़ा जा रहा है या इमेज से पहचाना जा रहा है, फिर वैल्यू जाँची जा रही हैं",
    step2: "चरण 02", values: "पहचाने गए मेडिकल मान", step3: "चरण 03", explanations: "रिपोर्ट विश्लेषण और व्याख्याएँ",
    normal: "सामान्य", high: "अधिक", low: "कम",
    statusUnavailable: "स्थिति उपलब्ध नहीं", rangeUnavailable: "रिपोर्ट में संदर्भ सीमा उपलब्ध नहीं",
    below: "से कम", above: "से अधिक", value: "मान", reference: "संदर्भ", unitUnavailable: "इकाई नहीं दी गई",
    medicalNote: "विश्लेषण और व्याख्याएँ Member 3 के रिपोर्ट विश्लेषक से आती हैं। यह जानकारी के लिए है, निदान नहीं। उपलब्ध होने पर संदर्भ सीमाएँ अपलोड की गई रिपोर्ट से ली जाती हैं।",
    maxError: "अधिकतम फ़ाइल आकार 10 MB है।", formatError: "कृपया PDF, PNG, JPG, JPEG या WEBP रिपोर्ट अपलोड करें।",
    emptyService: "रिपोर्ट टेक्स्ट खाली है।", languageError: "भाषा English, Hindi या Hinglish होनी चाहिए।",
    invalidResponse: "रिपोर्ट विश्लेषण सेवा से अमान्य जवाब मिला।", couldNotAnalyze: "रिपोर्ट का विश्लेषण नहीं हो सका।",
    unreachable: "स्थानीय रिपोर्ट विश्लेषक से संपर्क नहीं हो सका। Member 3 की रिपोर्ट API शुरू करके फिर प्रयास करें।",
    dependency: "रिपोर्ट विश्लेषण की एक निर्भरता उपलब्ध नहीं है। प्रोजेक्ट venv में Member 3/report_analyzer/requirements.txt इंस्टॉल करें।",
    unsupported: "समर्थित रिपोर्ट फ़ॉर्मेट PDF, PNG, JPG, JPEG और WEBP हैं।", emptyUpload: "अपलोड की गई रिपोर्ट खाली है।",
    noPdfText: "इस PDF में चुनने योग्य टेक्स्ट नहीं मिला। मौजूदा PDF प्रक्रिया स्कैन की गई PDF पर OCR नहीं करती; OCR के लिए पेज को तस्वीर के रूप में अपलोड करें।",
    noOcr: "इस तस्वीर में OCR को पढ़ने योग्य टेक्स्ट नहीं मिला। अधिक स्पष्ट तस्वीर आज़माएँ।",
    processError: "रिपोर्ट प्रोसेस नहीं हो सकी। फ़ाइल की वैधता जाँचें और अधिक स्पष्ट या टेक्स्ट वाली रिपोर्ट आज़माएँ।",
    resultsLanguage: (l) => `परिणाम ${l} में हैं। भाषा बदलने के बाद उन्हें अपडेट करने के लिए फिर विश्लेषण करें।`,
  },

  Hinglish: {
    eyebrow: "SMART MEDICAL REPORT ANALYZER", titleA: "Report", titleB: "Analyzer",
    intro: "Member 3 ki local text extraction aur reference-range pipeline se medical PDF, image ya pasted report text analyze karein.",
    step1: "STEP 01", uploadEnter: "Medical report upload karein ya enter karein", upload: "PDF ya photo upload karne ke liye click karein",
    formats: "Supported formats: PDF, JPG, PNG, WEBP", max: "Maximum file size: 10 MB",
    language: "Explanation ki language", imageNotice: "Image OCR Member 3 ki EasyOCR pipeline se locally chalta hai. Scanned PDFs par OCR nahi hota; scanned page ko image ke roop mein upload karein.",
    pdfNotice: "PDF text extraction aur analysis project service par locally chalte hain.",
    noParameters: "Report read hui, lekin koi supported medical parameter nahi mila.",
    chooseFile: "Pehle supported report file choose karein.", emptyText: "Pehle Hindi, Hinglish ya English mein report text type ya paste karein.",
    fileAnalyze: "Uploaded report analyze karein", textLabel: "Report text", languageHint: "Hindi / Hinglish / English",
    placeholder: "Report text yahan type ya paste karein...", textAnalyze: "Report text analyze karein",
    loading: "Report locally analyze ho rahi hai…", loadingDetail: "Parameters extract ho rahe hain, report ranges check ho rahi hain aur explanations tayyar ho rahi hain",
    loadingFileDetail: "Report ka text padha ya image se recognize kiya ja raha hai, phir values check ho rahi hain",
    step2: "STEP 02", values: "Detected Medical Values", step3: "STEP 03", explanations: "Report Analysis aur Explanations",
    normal: "Normal", high: "High", low: "Low",
    statusUnavailable: "Status available nahi", rangeUnavailable: "Report mein reference range available nahi",
    below: "Se kam", above: "Se zyada", value: "Value", reference: "Reference", unitUnavailable: "Unit mention nahi hai",
    medicalNote: "Analysis aur explanations Member 3 ke report analyzer se aati hain. Yeh educational support hai, diagnosis nahi. Reference ranges available hone par uploaded report se li jaati hain.",
    maxError: "Maximum file size 10 MB hai.", formatError: "PDF, PNG, JPG, JPEG ya WEBP report upload karein.",
    emptyService: "Report text khaali hai.", languageError: "Language English, Hindi ya Hinglish honi chahiye.",
    invalidResponse: "Report analysis service se invalid response mila.", couldNotAnalyze: "Report analyze nahi ho saki.",
    unreachable: "Local report analyzer se connect nahi ho saka. Member 3 report API start karke dobara try karein.",
    dependency: "Report analysis dependency missing hai. Project venv mein Member 3/report_analyzer/requirements.txt install karein.",
    unsupported: "Supported formats PDF, PNG, JPG, JPEG aur WEBP hain.", emptyUpload: "Uploaded report khaali hai.",
    noPdfText: "Is PDF mein selectable text nahi mila. Existing PDF pipeline scanned PDFs par OCR nahi karti; OCR ke liye page ko image ke roop mein upload karein.",
    noOcr: "Is image mein OCR ko readable text nahi mila. Zyada clear image try karein.",
    processError: "Report process nahi ho saki. File valid hai ya nahi check karein, phir clearer ya text-based report try karein.",
    resultsLanguage: (l) => `Results ${l} mein hain. Language change karke unhe update karne ke liye dobara analyze karein.`,
  },
};

function referenceLabel(reference, t) {
  if (!reference) return t.rangeUnavailable;
  if (reference.type === "range") return `${reference.low}–${reference.high}`;
  if (reference.type === "below") return `${t.below} ${reference.limit}`;
  if (reference.type === "above") return `${t.above} ${reference.limit}`;
  return t.rangeUnavailable;
}

function localizedStatus(status, t) {
  if (status === "Normal") return t.normal;
  if (status === "High") return t.high;
  if (status === "Low") return t.low;
  return t.statusUnavailable;
}

function translatedError(message, t) {
  const value = (message || "").toLowerCase();

  if (value.includes("cannot reach the local")) return t.unreachable;
  if (value.includes("invalid response")) return t.invalidResponse;
  if (value.includes("dependency") || value.includes("requirements.txt")) return t.dependency;
  if (value.includes("language must")) return t.languageError;
  if (value.includes("report text is empty")) return t.emptyService;
  if (value.includes("supported report formats")) return t.unsupported;
  if (value.includes("uploaded report is empty")) return t.emptyUpload;
  if (value.includes("maximum file size")) return t.maxError;
  if (value.includes("no selectable text")) return t.noPdfText;
  if (value.includes("ocr did not find")) return t.noOcr;
  if (value.includes("unable to process this report")) return t.processError;
  if (value.includes("could not be analyzed")) return t.couldNotAnalyze;

  return message || t.couldNotAnalyze;
}

function ReportAnalyzer() {
  const { language: appLanguage } = useLanguage();

  // Convert global language code into the language name expected by the API.
  const languageName =
    appLanguage === "hi" ? "Hindi" :
    appLanguage === "hinglish" ? "Hinglish" : "English";

  const t = COPY[languageName] || COPY.English;

  const [file, setFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [reportInput, setReportInput] = useState("");
  const [values, setValues] = useState([]);
  const [uploadNotice, setUploadNotice] = useState("");

  // Separate language used for medical explanations.
  const [explanationLanguage, setExplanationLanguage] = useState(languageName);
  const [resultLanguage, setResultLanguage] = useState("");

  const [loading, setLoading] = useState(false);
  const [analyzingFile, setAnalyzingFile] = useState(false);
  const [error, setError] = useState("");

  const inFlight = useRef(false);

  // Keep explanation language in sync with the global app language.
  useEffect(() => {
    setExplanationLanguage(languageName);
  }, [languageName]);

  const clearAnalysis = () => {
    setValues([]);
    setResultLanguage("");
    setError("");
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    clearAnalysis();
    setUploadNotice("");

    if (imagePreview) URL.revokeObjectURL(imagePreview);

    setImagePreview("");
    setFile(null);
    setReportInput("");

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError(t.maxError);
      event.target.value = "";
      return;
    }

    const extension = selectedFile.name.split(".").pop()?.toLowerCase();

    if (!SUPPORTED_EXTENSIONS.has(extension)) {
      setError(t.formatError);
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
    setImagePreview(extension === "pdf" ? "" : URL.createObjectURL(selectedFile));
    setUploadNotice(extension === "pdf" ? t.pdfNotice : t.imageNotice);
  };

  const applyAnalysis = (analysis) => {
    const parameters = analysis.parameters || {};
    const results = analysis.results || {};
    const explanations = analysis.explanations || {};
    const units = analysis.units || {};

    const analyzedValues = Object.entries(parameters).map(([name, value]) => ({
      name,
      value,
      unit: units[name] || "",
      ...(results[name] || {}),
      explanation: explanations[name] || "",
    }));

    setValues(analyzedValues);
    setResultLanguage(explanationLanguage);
    setError("");
    setUploadNotice(analyzedValues.length ? "" : t.noParameters);
  };

  const submit = async (mode) => {
    if (inFlight.current) return;

    if (mode === "file" && !file) {
      setError(t.chooseFile);
      return;
    }

    if (mode === "text" && !reportInput.trim()) {
      setError(t.emptyText);
      return;
    }

    inFlight.current = true;
    setLoading(true);
    setAnalyzingFile(mode === "file");
    setError("");
    clearAnalysis();

    try {
      const analysis = mode === "file"
        ? await analyzeReportFile(file, explanationLanguage)
        : await analyzeReportText(reportInput, explanationLanguage);

      applyAnalysis(analysis);
    } catch (analysisError) {
      setError(translatedError(analysisError.message, t));
    } finally {
      inFlight.current = false;
      setLoading(false);
      setAnalyzingFile(false);
    }
  };

  const removeFile = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);

    setFile(null);
    setImagePreview("");
    setReportInput("");
    setUploadNotice("");
    clearAnalysis();
  };

  const getFileSize = (bytes) => {
    if (!bytes) return "0 KB";

    const mb = bytes / (1024 * 1024);

    return mb >= 1
      ? `${mb.toFixed(2)} MB`
      : `${(bytes / 1024).toFixed(1)} KB`;
  };

  return (
    <div className="report-page">
      <section className="report-header">
        <div>
          <div className="report-eyebrow">
            <FileText size={14} /> {t.eyebrow}
          </div>

          <h1>{t.titleA} <span>{t.titleB}</span></h1>
          <p>{t.intro}</p>
        </div>

        <div className="report-header-icon">
          <HeartPulse size={35} />
        </div>
      </section>

      <div className="report-container">
        <section className="report-card">
          <div className="report-card-header">
            <div>
              <span>{t.step1}</span>
              <h2>{t.uploadEnter}</h2>
            </div>
            <FileCheck2 size={23} className="green-icon" />
          </div>

          <label className="upload-box">
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              disabled={loading}
            />

            <div className="upload-circle">
              <Upload size={27} />
            </div>

            <h3>{t.upload}</h3>
            <p>{t.formats}</p>
            <small>{t.max}</small>
          </label>

          <div className="report-language-field">
            <label htmlFor="report-language">{t.language}</label>

            <select
              id="report-language"
              value={explanationLanguage}
              onChange={(event) => setExplanationLanguage(event.target.value)}
              disabled={loading}
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
              <option value="Hinglish">Hinglish</option>
            </select>
          </div>

          {uploadNotice && (
            <div className="upload-notice">
              <AlertCircle size={18} />
              <span>{uploadNotice}</span>
            </div>
          )}

          {imagePreview && (
            <div className="report-image-preview-wrap">
              <img
                className="report-image-preview"
                src={imagePreview}
                alt="Uploaded medical report"
              />
            </div>
          )}

          {file && (
            <div className="file-preview">
              <div className="file-icon">
                <FileText size={22} />
              </div>

              <div className="file-details">
                <strong>{file.name}</strong>
                <span>
                  {getFileSize(file.size)} · {file.name.split(".").pop()?.toUpperCase()} report
                </span>
              </div>

              <button
                type="button"
                className="remove-btn"
                onClick={removeFile}
                disabled={loading}
                aria-label="Remove report file"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {file && (
            <button
              type="button"
              className="analyze-text-btn"
              onClick={() => submit("file")}
              disabled={loading}
            >
              <Search size={16} /> {t.fileAnalyze}
            </button>
          )}

          <div className="report-text-entry">
            <label htmlFor="report-text-input">
              {t.textLabel} <span>{t.languageHint}</span>
            </label>

            <textarea
              id="report-text-input"
              value={reportInput}
              onChange={(event) => setReportInput(event.target.value)}
              placeholder={t.placeholder}
              rows="5"
              disabled={loading}
            />

            <button
              type="button"
              className="analyze-text-btn"
              onClick={() => submit("text")}
              disabled={loading}
            >
              <Search size={16} /> {t.textAnalyze}
            </button>
          </div>

          {loading && (
            <div className="loading-box" role="status" aria-live="polite">
              <Loader2 size={20} className="spin" />

              <div>
                <strong>{t.loading}</strong>
                <span>
                  {analyzingFile ? t.loadingFileDetail : t.loadingDetail}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="error-box" role="alert">
              <AlertCircle size={19} />
              <span>{error}</span>
            </div>
          )}
        </section>

        {values.length > 0 && (
          <>
            <section className="report-card">
              <div className="report-card-header">
                <div>
                  <span>{t.step2}</span>
                  <h2>{t.values}</h2>
                </div>
                <Activity size={23} className="green-icon" />
              </div>

              <div className="values-grid">
                {values.map((item) => (
                  <div className="value-card" key={item.name}>
                    <div className="value-card-top">
                      <div className="value-icon">
                        <Droplets size={17} />
                      </div>

                      {item.status === "Normal"
                        ? <CheckCircle2 size={16} className="value-check" />
                        : <AlertCircle size={16} className="value-check" />}
                    </div>

                    <span>{item.name}</span>

                    <strong>
                      {item.value}{item.unit ? ` ${item.unit}` : ""}
                    </strong>

                    <em>
                      {localizedStatus(item.status, t)} · {referenceLabel(item.reference, t)}
                    </em>

                    {!item.unit && <small>{t.unitUnavailable}</small>}
                  </div>
                ))}
              </div>
            </section>

            <section className="report-card">
              <div className="report-card-header">
                <div>
                  <span>{t.step3}</span>
                  <h2>{t.explanations}</h2>
                </div>
                <Search size={23} className="green-icon" />
              </div>

              <div className="summary-list">
                {values.map((item) => (
                  <article
                    className={`summary-item ${
                      item.status === "Normal"
                        ? "success"
                        : item.status === "High" || item.status === "Low"
                          ? "warning"
                          : "info"
                    }`}
                    key={item.name}
                  >
                    {item.status === "Normal"
                      ? <CheckCircle2 size={19} />
                      : <AlertCircle size={19} />}

                    <div>
                      <strong>
                        {item.name}: {localizedStatus(item.status, t)}
                      </strong>

                      <p>
                        {t.value}: {item.value}{item.unit ? ` ${item.unit}` : ""}
                        {" · "}
                        {t.reference}: {referenceLabel(item.reference, t)}
                      </p>

                      {item.explanation && <p>{item.explanation}</p>}
                    </div>
                  </article>
                ))}
              </div>

              <div className="medical-note">
                <AlertCircle size={18} />
                <p>{t.medicalNote}</p>
              </div>

              {resultLanguage && explanationLanguage !== resultLanguage && (
                <div className="upload-notice" role="status">
                  {t.resultsLanguage(resultLanguage)}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default ReportAnalyzer;
