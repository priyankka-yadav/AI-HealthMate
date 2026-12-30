
import { useEffect, useMemo, useState } from "react";
import {
  Brain,
  HeartPulse,
  Thermometer,
  Activity,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  Stethoscope,
  Sparkles,
} from "lucide-react";

import { useLanguage } from "../i18n/LanguageContext.jsx";

import {
  fetchDiseaseSymptoms,
  predictDisease,
} from "../services/diseasePredictionApi.js";

import "./DiseasePrediction.css";

const displaySymptom = (symptom) =>
  symptom.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const translations = {
  en: {
    eyebrow: "AI HEALTH SCREENING",
    title: "Disease",
    titleHighlight: "Prediction",
    description: "Enter your basic health information and symptoms to receive an AI-assisted preliminary health screening.",
    healthNotice: "Important health notice",
    disclaimer: "This tool is for educational and screening purposes only. It does not provide a medical diagnosis or replace professional medical advice.",
    modelPerformance: "Model Performance",
    evaluationTitle: "Model Evaluation Metrics · Uncommon Disease",
    accuracy: "Top-1 Accuracy",
    balancedAccuracy: "Balanced Accuracy",
    macroF1: "Macro F1-Score",
    macroPrecision: "Macro Precision",
    macroRecall: "Macro Recall",
    weightedF1: "Weighted F1-Score",
    top3: "Top-3 Accuracy",
    top5: "Top-5 Accuracy",
    evaluationNote: "Overall Uncommon Disease model evaluation. These are not confidence scores for individual predictions.",
    selectedSymptoms: "Selected symptoms",
    healthInformation: "HEALTH INFORMATION",
    tellSymptoms: "Tell us about your symptoms",
    modelSymptoms: "Symptoms from the prediction model",
    symptomHint: "Select from the trained model’s symptom vocabulary. Age and gender are not model inputs.",
    loadingSymptoms: "Loading model symptoms…",
    searchAll: "Search all",
    modelSymptomsSuffix: "model symptoms",
    uncommonSymptomInstruction: "Please select at least 5 symptoms for better prediction.",
    searchPlaceholder: "Search symptoms…",
    noResults: "No model symptoms match that search.",
    showingMatches: "Showing the first 40 matches. Refine your search for more.",
    reset: "Reset",
    analyzing: "Analyzing…",
    analyze: "Analyze Symptoms",
    selectWarning: "Select at least one symptom",
    selectMessage: "Choose one or more symptoms from the model vocabulary before running a prediction.",
    noPrediction: "No prediction available",
    noPredictionMessage: "The model could not produce a prediction for these symptoms.",
    serviceUnavailable: "Prediction service unavailable",
    topDiseases: "Top possible diseases",
    aiScreening: "AI SCREENING",
    analyzingSelected: "Analyzing selected symptoms",
    generating: "The saved Member 3 model is generating its top predictions.",
    resultHere: "Your result will appear here",
    resultDescription: "Complete the symptom assessment and click “Analyze Symptoms” to see your preliminary screening result.",
    recommendedSpecialist: "Recommended specialist:",
    notRecognized: "Not recognized by the model:",
    howItWorks: "How it works",
    step1: "Enter information",
    step1Description: "Select symptoms included in the trained model.",
    step2: "AI screening",
    step2Description: "Your responses are analyzed for patterns.",
    step3: "Review result",
    step3Description: "Use the result as a health-information guide.",
    emergencyTitle: "Experiencing severe symptoms?",
    emergencyDescription: "Seek immediate medical attention for serious or rapidly worsening symptoms.",
    present: "present",
    modeLabel: "Prediction mode",
    modeTitle: "Choose a disease group",
    commonMode: "Common Disease",
    uncommonMode: "Uncommon Disease",
    commonModeNote: "Reviewed symptom-pattern rules suggest matches only when several symptom groups overlap. This mode does not calculate probabilities.",
    uncommonModeNote: "The saved One-vs-Rest Logistic Regression model ranks diseases from the full symptom vocabulary. Select at least five distinct symptoms.",
  },

  hi: {
    eyebrow: "AI स्वास्थ्य जांच",
    title: "बीमारी की",
    titleHighlight: "भविष्यवाणी",
    description: "AI की सहायता से शुरुआती स्वास्थ्य जांच प्राप्त करने के लिए अपनी स्वास्थ्य जानकारी और लक्षण दर्ज करें।",
    healthNotice: "महत्वपूर्ण स्वास्थ्य सूचना",
    disclaimer: "यह टूल केवल शैक्षिक और शुरुआती जांच के उद्देश्य से है। यह मेडिकल डायग्नोसिस या डॉक्टर की सलाह का विकल्प नहीं है।",
    modelPerformance: "मॉडल का प्रदर्शन",
    evaluationTitle: "मॉडल मूल्यांकन मेट्रिक्स · असामान्य बीमारी",
    accuracy: "सटीकता (Top-1)",
    macroF1: "Macro F1-score",
    balancedAccuracy: "Balanced Accuracy",
    macroPrecision: "Macro precision",
    macroRecall: "Macro recall",
    weightedF1: "Weighted F1-score",
    weightedPrecision: "Weighted precision",
    weightedRecall: "Weighted recall",
    top3: "Top-3 सटीकता",
    top5: "Top-5 सटीकता",
    evaluationNote: "असामान्य बीमारी मॉडल का समग्र मूल्यांकन। ये अलग-अलग भविष्यवाणियों के confidence scores नहीं हैं।",
    selectedSymptoms: "चुने गए लक्षण",
    healthInformation: "स्वास्थ्य जानकारी",
    tellSymptoms: "अपने लक्षणों के बारे में बताएं",
    modelSymptoms: "प्रेडिक्शन मॉडल के लक्षण",
    symptomHint: "ट्रेंड मॉडल की लक्षण सूची से चुनें। उम्र और जेंडर मॉडल के इनपुट नहीं हैं।",
    loadingSymptoms: "मॉडल के लक्षण लोड हो रहे हैं…",
    searchAll: "सभी",
    modelSymptomsSuffix: "मॉडल लक्षण खोजें",
    uncommonSymptomInstruction: "बेहतर भविष्यवाणी के लिए कृपया कम से कम 5 लक्षण चुनें।",
    searchPlaceholder: "लक्षण खोजें…",
    noResults: "इस खोज से मेल खाने वाला कोई मॉडल लक्षण नहीं मिला।",
    showingMatches: "पहले 40 परिणाम दिखाए जा रहे हैं। अधिक परिणामों के लिए खोज को बेहतर बनाएं।",
    reset: "रीसेट",
    analyzing: "विश्लेषण हो रहा है…",
    analyze: "लक्षणों का विश्लेषण करें",
    selectWarning: "कम से कम एक लक्षण चुनें",
    selectMessage: "प्रेडिक्शन शुरू करने से पहले मॉडल की सूची से एक या अधिक लक्षण चुनें।",
    noPrediction: "कोई भविष्यवाणी उपलब्ध नहीं",
    noPredictionMessage: "मॉडल इन लक्षणों के आधार पर भविष्यवाणी नहीं कर सका।",
    serviceUnavailable: "प्रेडिक्शन सेवा उपलब्ध नहीं है",
    topDiseases: "संभावित बीमारियां",
    aiScreening: "AI स्वास्थ्य जांच",
    analyzingSelected: "चुने गए लक्षणों का विश्लेषण हो रहा है",
    generating: "Member 3 मॉडल संभावित परिणाम तैयार कर रहा है।",
    resultHere: "आपका परिणाम यहां दिखाई देगा",
    resultDescription: "लक्षण चुनें और शुरुआती स्वास्थ्य जांच का परिणाम देखने के लिए “लक्षणों का विश्लेषण करें” पर क्लिक करें।",
    recommendedSpecialist: "सुझाए गए विशेषज्ञ:",
    notRecognized: "मॉडल द्वारा पहचाने नहीं गए लक्षण:",
    howItWorks: "यह कैसे काम करता है",
    step1: "जानकारी दर्ज करें",
    step1Description: "ट्रेंड मॉडल में शामिल लक्षण चुनें।",
    step2: "AI जांच",
    step2Description: "आपके चुने गए लक्षणों के पैटर्न का विश्लेषण किया जाता है।",
    step3: "परिणाम देखें",
    step3Description: "परिणाम को स्वास्थ्य जानकारी के रूप में उपयोग करें।",
    emergencyTitle: "क्या गंभीर लक्षण महसूस हो रहे हैं?",
    emergencyDescription: "गंभीर या तेजी से बिगड़ते लक्षणों पर तुरंत चिकित्सा सहायता लें।",
    present: "मौजूद",
    modeLabel: "भविष्यवाणी मोड",
    modeTitle: "बीमारी का समूह चुनें",
    commonMode: "सामान्य बीमारी",
    uncommonMode: "असामान्य बीमारी",
    commonModeNote: "समीक्षित लक्षण-पैटर्न नियम कई समूहों के मेल पर ही सुझाव देते हैं। यह मोड संभावना की गणना नहीं करता।",
    uncommonModeNote: "सहेजा गया One-vs-Rest Logistic Regression मॉडल पूरे लक्षण समूह से बीमारियों की रैंकिंग करता है। कम से कम पांच अलग लक्षण चुनें।",
  },

  hinglish: {
    eyebrow: "AI HEALTH SCREENING",
    title: "Disease",
    titleHighlight: "Prediction",
    description: "AI-assisted preliminary health screening ke liye apni basic health information aur symptoms enter karein.",
    healthNotice: "Important Health Notice",
    disclaimer: "Ye tool sirf educational aur screening purposes ke liye hai. Ye medical diagnosis ya professional doctor ki advice ka replacement nahi hai.",
    modelPerformance: "Model Performance",
    evaluationTitle: "Model Evaluation Metrics · Uncommon Disease",
    accuracy: "Accuracy (Top-1)",
    macroF1: "Macro F1-score",
    balancedAccuracy: "Balanced Accuracy",
    macroPrecision: "Macro precision",
    macroRecall: "Macro recall",
    weightedF1: "Weighted F1-score",
    weightedPrecision: "Weighted precision",
    weightedRecall: "Weighted recall",
    top3: "Top-3 accuracy",
    top5: "Top-5 accuracy",
    evaluationNote: "Uncommon Disease model ka overall evaluation. Ye individual predictions ke confidence scores nahi hain.",
    selectedSymptoms: "Selected Symptoms",
    healthInformation: "HEALTH INFORMATION",
    tellSymptoms: "Apne symptoms ke baare mein batayein",
    modelSymptoms: "Prediction model ke symptoms",
    symptomHint: "Trained model ki symptom list se select karein. Age aur gender model ke inputs nahi hain.",
    loadingSymptoms: "Model symptoms load ho rahe hain…",
    searchAll: "Search all",
    modelSymptomsSuffix: "model symptoms",
    uncommonSymptomInstruction: "Better prediction ke liye please kam se kam 5 symptoms select karein.",
    searchPlaceholder: "Symptoms search karein…",
    noResults: "Is search se match karta koi model symptom nahi mila.",
    showingMatches: "First 40 matches dikhaye ja rahe hain. More results ke liye search refine karein.",
    reset: "Reset",
    analyzing: "Analyzing…",
    analyze: "Analyze Symptoms",
    selectWarning: "At least one symptom select karein",
    selectMessage: "Prediction run karne se pehle model vocabulary se ek ya zyada symptoms choose karein.",
    noPrediction: "No prediction available",
    noPredictionMessage: "Model in symptoms ke basis par prediction generate nahi kar saka.",
    serviceUnavailable: "Prediction service unavailable",
    topDiseases: "Top possible diseases",
    aiScreening: "AI SCREENING",
    analyzingSelected: "Selected symptoms analyze ho rahe hain",
    generating: "Saved Member 3 model top predictions generate kar raha hai.",
    resultHere: "Aapka result yahan show hoga",
    resultDescription: "Symptom assessment complete karein aur preliminary screening result dekhne ke liye “Analyze Symptoms” par click karein.",
    recommendedSpecialist: "Recommended specialist:",
    notRecognized: "Model ne recognize nahi kiye:",
    howItWorks: "How it works",
    step1: "Information enter karein",
    step1Description: "Trained model mein included symptoms select karein.",
    step2: "AI screening",
    step2Description: "Aapke selected symptoms ke patterns analyze hote hain.",
    step3: "Result review karein",
    step3Description: "Result ko health-information guide ki tarah use karein.",
    emergencyTitle: "Kya severe symptoms experience ho rahe hain?",
    emergencyDescription: "Serious ya rapidly worsening symptoms par immediate medical attention lein.",
    present: "present",
    modeLabel: "Prediction mode",
    modeTitle: "Disease group choose karein",
    commonMode: "Common Disease",
    uncommonMode: "Uncommon Disease",
    commonModeNote: "Reviewed symptom-pattern rules tabhi matches dikhate hain jab kai symptom groups overlap karein. Is mode mein probabilities calculate nahi hoti.",
    uncommonModeNote: "Saved One-vs-Rest Logistic Regression model full symptom vocabulary se diseases rank karta hai. Kam se kam 5 alag symptoms select karein.",
  },
};

const symptomTranslations = {
  fever: { hi: "बुखार", hinglish: "Bukhar" },
  cough: { hi: "खांसी", hinglish: "Khansi" },
  fatigue: { hi: "थकान", hinglish: "Thakan" },
  headache: { hi: "सिरदर्द", hinglish: "Headache" },
  "shortness of breath": { hi: "सांस लेने में तकलीफ", hinglish: "Saans lene mein takleef" },
  "sharp chest pain": { hi: "सीने में तेज दर्द", hinglish: "Seene mein tez dard" },
  nausea: { hi: "जी मिचलाना", hinglish: "Ji michlana" },
  dizziness: { hi: "चक्कर आना", hinglish: "Chakkar aana" },
};

function DiseasePrediction() {
  const { language } = useLanguage();
  const t = translations[language] || translations.en;

  const [mode, setMode] = useState("common");
  const [symptoms, setSymptoms] = useState([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [symptomSearch, setSymptomSearch] = useState("");
  const [symptomsLoading, setSymptomsLoading] = useState(true);
  const [symptomsError, setSymptomsError] = useState("");
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [result, setResult] = useState(null);

  const getSymptomLabel = (symptom) => {
    if (language === "en") return displaySymptom(symptom);

    const translated = symptomTranslations[symptom.toLowerCase()];
    return translated?.[language] || displaySymptom(symptom);
  };

  useEffect(() => {
    let active = true;

    fetchDiseaseSymptoms(mode)
      .then((vocabulary) => {
        if (active) setSymptoms(vocabulary);
      })
      .catch((error) => {
        if (active) setSymptomsError(error.message);
      })
      .finally(() => {
        if (active) setSymptomsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mode]);

  const changeMode = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setSymptoms([]);
    setSymptomsLoading(true);
    setSymptomsError("");
    setSelectedSymptoms([]);
    setSymptomSearch("");
    setResult(null);
  };

  const filteredSymptoms = useMemo(() => {
    const query = symptomSearch.trim().toLowerCase();

    return symptoms
      .filter((symptom, index) => index >= 8 || Boolean(query))
      .filter((symptom) => !query || symptom.includes(query))
      .slice(0, 40);
  }, [symptoms, symptomSearch]);

  const featuredSymptoms = symptoms.slice(0, 8);

  const toggleSymptom = (symptom) => {
    setSelectedSymptoms((current) =>
      current.includes(symptom)
        ? current.filter((item) => item !== symptom)
        : [...current, symptom]
    );

    setResult(null);
  };

  const handlePrediction = async (e) => {
    e.preventDefault();

    if (!selectedSymptoms.length) {
      setResult({
        type: "warning",
        title: t.selectWarning,
        message: t.selectMessage,
      });
      return;
    }

    setPredictionLoading(true);
    setResult(null);

    try {
      const response = await predictDisease(selectedSymptoms, mode);

      const predictions = mode === "common" ? response.matches : response.top_predictions;
      if (response.status !== "success" || !predictions?.length) {
        setResult({
          type: "warning",
          title: t.noPrediction,
          message: response.message || t.noPredictionMessage,
          unrecognizedSymptoms: response.unrecognized_symptoms || [],
        });
        return;
      }

      setResult({
        type: "predictions",
        title: t.topDiseases,
        message: response.disclaimer,
        predictions,
        mode,
        unrecognizedSymptoms: response.unrecognized_symptoms || [],
      });
    } catch (error) {
      setResult({
        type: "warning",
        title: t.serviceUnavailable,
        message: error.message,
      });
    } finally {
      setPredictionLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedSymptoms([]);
    setSymptomSearch("");
    setResult(null);
  };

  return (
    <div className="disease-page">

      <section className="disease-header">
        <div>
          <div className="disease-eyebrow">
            <Sparkles size={14} />
            {t.eyebrow}
          </div>

          <h1>
            {t.title} <span>{t.titleHighlight}</span>
          </h1>

          <p>{t.description}</p>
        </div>

        <div className="prediction-header-icon">
          <Brain size={38} />
        </div>
      </section>

      <div className="prediction-disclaimer">
        <ShieldCheck size={18} />
        <div>
          <strong>{t.healthNotice}</strong>
          <p>{t.disclaimer}</p>
        </div>
      </div>

      <section className="model-evaluation-card disease-mode-card" aria-label="Prediction mode">
        <div className="model-evaluation-heading">
          <div className="section-icon">
            <Brain size={20} />
          </div>

          <div>
            <span className="section-label">{t.modeLabel}</span>
            <h2 id="model-evaluation-title">{t.modeTitle}</h2>
          </div>
        </div>

        <div className="disease-mode-options" role="group" aria-label="Prediction mode">
          <button type="button" className={mode === "common" ? "active" : ""} aria-pressed={mode === "common"} onClick={() => changeMode("common")}>{t.commonMode}</button>
          <button type="button" className={mode === "detailed" ? "active" : ""} aria-pressed={mode === "detailed"} onClick={() => changeMode("detailed")}>{t.uncommonMode}</button>
        </div>
        <p className="model-evaluation-note">{mode === "common" ? t.commonModeNote : t.uncommonModeNote}</p>
      </section>

      {mode === "detailed" && (
        <section className="model-evaluation-card" aria-labelledby="model-performance-title">
          <div className="model-evaluation-heading">
            <div className="section-icon">
              <Brain size={20} />
            </div>
            <div>
              <span className="section-label">{t.modelPerformance}</span>
              <h2 id="model-performance-title">{t.evaluationTitle}</h2>
            </div>
          </div>
          <div className="model-metrics-grid">
            {[
              [t.accuracy, "84.22%"],
              [t.top3, "95.43%"],
              [t.top5, "97.91%"],
              [t.balancedAccuracy, "86.74%"],
              [t.macroPrecision, "80.82%"],
              [t.macroRecall, "86.74%"],
              [t.macroF1, "82.64%"],
              [t.weightedF1, "84.45%"],
            ].map(([label, value]) => (
              <div className="model-metric" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <p className="model-evaluation-note">{t.evaluationNote}</p>
        </section>
      )}

      {selectedSymptoms.length > 0 && (
        <section className="selected-diseases-section selected-symptoms-summary">
          <h3>{t.selectedSymptoms}</h3>

          <div className="selected-symptoms-list">
            {selectedSymptoms.map((symptom) => (
              <span className="selected-symptom-chip" key={symptom}>
                <CheckCircle2 size={15} />
                {getSymptomLabel(symptom)}
                <button type="button" className="remove-symptom" onClick={() => toggleSymptom(symptom)} aria-label={`Remove ${getSymptomLabel(symptom)}`}>×</button>
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="prediction-layout">

        <form className="prediction-card" onSubmit={handlePrediction}>
          <div className="prediction-card-header">
            <div className="section-icon">
              <Stethoscope size={21} />
            </div>

            <div>
              <span className="section-label">{t.healthInformation}</span>
              <h2>{t.tellSymptoms}</h2>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">{t.modelSymptoms}</div>

            <p className="symptom-hint">{t.symptomHint}</p>

            {symptomsLoading ? (
              <p className="symptom-hint" role="status">
                {t.loadingSymptoms}
              </p>
            ) : symptomsError ? (
              <p className="disease-api-error" role="alert">
                {symptomsError}
              </p>
            ) : (
              <>
                <div className="symptom-grid">
                  {featuredSymptoms.map((symptom, index) => {
                    const icons = [Thermometer, Activity, HeartPulse, AlertCircle];
                    const Icon = icons[index % icons.length];

                    return (
                      <SymptomField
                        key={symptom}
                        icon={<Icon size={17} />}
                        label={getSymptomLabel(symptom)}
                        checked={selectedSymptoms.includes(symptom)}
                        onChange={() => toggleSymptom(symptom)}
                        presentLabel={t.present}
                      />
                    );
                  })}
                </div>

                <div className="symptom-search-section">
                  {mode === "detailed" && (
                    <p className="uncommon-symptom-instruction" role="note">
                      {t.uncommonSymptomInstruction}
                    </p>
                  )}

                  <label className="symptom-search-label" htmlFor="symptom-search">
                    {t.searchPlaceholder}
                  </label>

                  <input
                    id="symptom-search"
                    className="disease-search-input"
                    type="search"
                    value={symptomSearch}
                    onChange={(event) => setSymptomSearch(event.target.value)}
                    placeholder={t.searchPlaceholder}
                  />

                  {symptomSearch.trim() && (
                    <div className="symptom-search-results">
                      {filteredSymptoms.length ? (
                        filteredSymptoms.map((symptom) => (
                          <SymptomField
                            key={symptom}
                            icon={<Activity size={17} />}
                            label={getSymptomLabel(symptom)}
                            checked={selectedSymptoms.includes(symptom)}
                            onChange={() => toggleSymptom(symptom)}
                            presentLabel={t.present}
                          />
                        ))
                      ) : (
                        <p className="disease-no-results">{t.noResults}</p>
                      )}
                    </div>
                  )}

                  {symptomSearch.trim() && filteredSymptoms.length === 40 && (
                    <p className="symptom-hint">{t.showingMatches}</p>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="prediction-actions">
            <button
              type="button"
              className="reset-button"
              onClick={resetForm}
            >
              <RotateCcw size={17} />
              {t.reset}
            </button>

            <button
              type="submit"
              className="predict-button"
              disabled={predictionLoading || symptomsLoading || Boolean(symptomsError) || !selectedSymptoms.length || (mode === "detailed" && selectedSymptoms.length < 5)}
            >
              {predictionLoading ? <Activity size={18} /> : <Brain size={18} />}
              {predictionLoading ? t.analyzing : t.analyze}
              {!predictionLoading && <ArrowRight size={17} />}
            </button>
          </div>
        </form>

        <aside className="prediction-side">

          <div className="result-card">
            <div className="result-card-top">
              <div className="result-icon">
                {result?.type === "warning" ? (
                  <AlertCircle size={25} />
                ) : (
                  <Brain size={25} />
                )}
              </div>

              <span>{t.aiScreening}</span>
            </div>

            {predictionLoading ? (
              <div className="empty-result" role="status">
                <div className="empty-brain">
                  <Activity size={35} />
                </div>
                <h3>{t.analyzingSelected}</h3>
                <p>{t.generating}</p>
              </div>
            ) : !result ? (
              <div className="empty-result">
                <div className="empty-brain">
                  <Brain size={35} />
                </div>

                <h3>{t.resultHere}</h3>
                <p>{t.resultDescription}</p>
              </div>
            ) : (
              <div className={`result-content ${result.type}`}>
                <div className="result-status">
                  {result.type === "normal" ? (
                    <CheckCircle2 size={25} />
                  ) : (
                    <AlertCircle size={25} />
                  )}
                </div>

                <h3>{result.title}</h3>
                {!result.predictions?.length && <p>{result.message}</p>}
                {result.predictions?.length > 0 && (
                  <div className="model-predictions">
                    {result.predictions.map((prediction) => (
                      <article className="model-prediction" key={prediction.rank || prediction.condition}>
                        <div className="model-prediction-heading">
                          <span>
                            {prediction.rank || result.predictions.indexOf(prediction) + 1}. {result.mode === "common" ? prediction.condition : prediction.disease}
                          </span>

                          <strong>
                            {result.mode === "detailed" && `${Number(prediction.model_confidence).toFixed(2)}%`}
                          </strong>
                        </div>

                        {result.mode === "detailed" && <div
                          className="model-score-track"
                          role="progressbar"
                          aria-label={`${result.mode === "common" ? prediction.condition : prediction.disease} score`}
                          aria-valuemin="0"
                          aria-valuemax="100"
                          aria-valuenow={Math.min(
                            100,
                            Math.max(0, Number(result.mode === "common" ? prediction.pattern_coverage_percent : prediction.model_confidence) || 0)
                          )}
                        >
                          <span
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, Number(result.mode === "common" ? prediction.pattern_coverage_percent : prediction.model_confidence) || 0)
                              )}%`,
                            }}
                          />
                        </div>}

                        {prediction.recommended_specialist && (
                          <p className="model-specialist">
                            <Stethoscope size={14} />
                            {result.mode === "common" ? "Recommended first contact:" : t.recommendedSpecialist} {prediction.recommended_specialist}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}

                <p className="disease-medical-disclaimer">
                  This is an AI-generated prediction, not a confirmed medical diagnosis. Please consult a qualified doctor for proper evaluation and treatment.
                </p>

                {result.unrecognizedSymptoms?.length > 0 && (
                  <p className="disease-api-error">
                    {t.notRecognized} {result.unrecognizedSymptoms.join(", ")}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="how-card">
            <div className="how-title">
              <Brain size={18} />
              {t.howItWorks}
            </div>

            <div className="how-step">
              <span>01</span>
              <div>
                <strong>{t.step1}</strong>
                <p>{t.step1Description}</p>
              </div>
            </div>

            <div className="how-step">
              <span>02</span>
              <div>
                <strong>{t.step2}</strong>
                <p>{t.step2Description}</p>
              </div>
            </div>

            <div className="how-step">
              <span>03</span>
              <div>
                <strong>{t.step3}</strong>
                <p>{t.step3Description}</p>
              </div>
            </div>
          </div>

          <div className="emergency-card">
            <AlertCircle size={19} />
            <div>
              <strong>{t.emergencyTitle}</strong>
              <p>{t.emergencyDescription}</p>
            </div>
          </div>

        </aside>
      </div>
    </div>
  );
}

function SymptomField({ icon, label, checked, onChange, presentLabel }) {
  return (
    <div className="symptom-field">
      <div className="symptom-label">
        <div className="symptom-icon">{icon}</div>
        <span>{label}</span>
      </div>

      <label className="symptom-toggle" aria-label={`${label} ${presentLabel}`}>
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
        />
        <span className="symptom-checkbox" aria-hidden="true" />
      </label>
    </div>
  );
}

export default DiseasePrediction;
