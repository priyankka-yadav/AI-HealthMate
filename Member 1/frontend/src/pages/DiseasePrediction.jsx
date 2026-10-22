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
  Search,
} from "lucide-react";

import {
  fetchDiseaseSymptoms,
  predictDisease,
} from "../services/diseasePredictionApi.js";
import "./DiseasePrediction.css";

const COMMON_SYMPTOMS = [
  "fever",
  "cough",
  "fatigue",
  "headache",
  "shortness of breath",
  "sharp chest pain",
  "nausea",
  "dizziness",
];

const displaySymptom = (symptom) =>
  symptom.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

function DiseasePrediction() {
  const [symptoms, setSymptoms] = useState([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [symptomSearch, setSymptomSearch] = useState("");
  const [symptomsLoading, setSymptomsLoading] = useState(true);
  const [symptomsError, setSymptomsError] = useState("");
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    fetchDiseaseSymptoms()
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
  }, []);

  const commonSymptoms = useMemo(
    () => COMMON_SYMPTOMS.filter((symptom) => symptoms.includes(symptom)),
    [symptoms]
  );
  const filteredSymptoms = useMemo(() => {
    const query = symptomSearch.trim().toLowerCase();
    return symptoms
      .filter((symptom) => !commonSymptoms.includes(symptom))
      .filter((symptom) => !query || symptom.includes(query))
      .slice(0, 40);
  }, [symptoms, commonSymptoms, symptomSearch]);

  const toggleSymptom = (symptom) => {
    setSelectedSymptoms((current) => current.includes(symptom)
      ? current.filter((item) => item !== symptom)
      : [...current, symptom]);
    setResult(null);
  };

  const handlePrediction = async (e) => {
    e.preventDefault();
    if (!selectedSymptoms.length) {
      setResult({
        type: "warning",
        title: "Select at least one symptom",
        message: "Choose one or more symptoms from the model vocabulary before running a prediction.",
      });
      return;
    }

    setPredictionLoading(true);
    setResult(null);
    try {
      const response = await predictDisease(selectedSymptoms);
      if (response.status !== "success" || !response.top_predictions?.length) {
        setResult({
          type: "warning",
          title: "No prediction available",
          message: response.message || "The model could not produce a prediction for these symptoms.",
          unrecognizedSymptoms: response.unrecognized_symptoms || [],
        });
        return;
      }
      setResult({
        type: "predictions",
        title: "Top possible diseases",
        message: response.disclaimer,
        predictions: response.top_predictions,
        unrecognizedSymptoms: response.unrecognized_symptoms || [],
      });
    } catch (error) {
      setResult({
        type: "warning",
        title: "Prediction service unavailable",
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

      {/* =========================
          PAGE HEADER
      ========================= */}

      <section className="disease-header">

        <div>

          <div className="disease-eyebrow">
            <Sparkles size={14} />
            AI HEALTH SCREENING
          </div>

          <h1>
            Disease <span>Prediction</span>
          </h1>

          <p>
            Enter your basic health information and symptoms
            to receive an AI-assisted preliminary health
            screening.
          </p>

        </div>

        <div className="prediction-header-icon">
          <Brain size={38} />
        </div>

      </section>


      {/* =========================
          DISCLAIMER
      ========================= */}

      <div className="prediction-disclaimer">

        <ShieldCheck size={18} />

        <div>
          <strong>Important health notice</strong>

          <p>
            This tool is for educational and screening purposes
            only. It does not provide a medical diagnosis or
            replace professional medical advice.
          </p>
        </div>

      </div>


      {selectedSymptoms.length > 0 && (
        <section className="selected-diseases-section selected-symptoms-summary">
          <h3>Selected symptoms</h3>
          <div className="selected-symptoms-list">
            {selectedSymptoms.map((symptom) => (
              <span className="selected-symptom-chip" key={symptom}>
                <CheckCircle2 size={15} />
                {displaySymptom(symptom)}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* =========================
          MAIN CONTENT
      ========================= */}

      <div className="prediction-layout">


        {/* =========================
            FORM
        ========================= */}

        <form
          className="prediction-card"
          onSubmit={handlePrediction}
        >

          <div className="prediction-card-header">

            <div className="section-icon">
              <Stethoscope size={21} />
            </div>

            <div>
              <span className="section-label">
                HEALTH INFORMATION
              </span>

              <h2>
                Tell us about your symptoms
              </h2>
            </div>

          </div>


          {/* SYMPTOMS */}

          <div className="form-section">

            <div className="form-section-title">
              Symptoms from the prediction model
            </div>
            <p className="symptom-hint">
              Select from the trained model’s symptom vocabulary. Age and gender are not model inputs.
            </p>

            {symptomsLoading ? (
              <p className="symptom-hint" role="status">Loading model symptoms…</p>
            ) : symptomsError ? (
              <p className="disease-api-error" role="alert">{symptomsError}</p>
            ) : (
              <>
                <div className="symptom-grid">
                  {commonSymptoms.map((symptom, index) => {
                    const icons = [Thermometer, Activity, HeartPulse, AlertCircle];
                    const Icon = icons[index % icons.length];
                    return (
                      <SymptomField
                        key={symptom}
                        icon={<Icon size={17} />}
                        label={displaySymptom(symptom)}
                        checked={selectedSymptoms.includes(symptom)}
                        onChange={() => toggleSymptom(symptom)}
                      />
                    );
                  })}
                </div>

                <div className="symptom-search-section">
                  <label className="symptom-search-label" htmlFor="symptom-search">
                    Search all {symptoms.length} model symptoms
                  </label>
                  <input
                    id="symptom-search"
                    className="disease-search-input"
                    type="search"
                    value={symptomSearch}
                    onChange={(event) => setSymptomSearch(event.target.value)}
                    placeholder="Search symptoms…"
                  />
                  {symptomSearch.trim() && (
                    <div className="symptom-search-results">
                      {filteredSymptoms.length ? filteredSymptoms.map((symptom) => (
                        <SymptomField
                          key={symptom}
                          icon={<Activity size={17} />}
                          label={displaySymptom(symptom)}
                          checked={selectedSymptoms.includes(symptom)}
                          onChange={() => toggleSymptom(symptom)}
                        />
                      )) : (
                        <p className="disease-no-results">No model symptoms match that search.</p>
                      )}
                    </div>
                  )}
                  {symptomSearch.trim() && filteredSymptoms.length === 40 && (
                    <p className="symptom-hint">Showing the first 40 matches. Refine your search for more.</p>
                  )}
                </div>
              </>
            )}

          </div>


          {/* BUTTONS */}

          <div className="prediction-actions">

            <button
              type="button"
              className="reset-button"
              onClick={resetForm}
            >
              <RotateCcw size={17} />
              Reset
            </button>

            <button
              type="submit"
              className="predict-button"
              disabled={predictionLoading || symptomsLoading || Boolean(symptomsError)}
            >
              {predictionLoading ? <Activity size={18} /> : <Brain size={18} />}
              {predictionLoading ? "Analyzing…" : "Analyze Symptoms"}
              {!predictionLoading && <ArrowRight size={17} />}
            </button>

          </div>

        </form>


        {/* =========================
            RESULT PANEL
        ========================= */}

        <aside className="prediction-side">


          {/* RESULT */}

          <div className="result-card">

            <div className="result-card-top">

              <div className="result-icon">
                {result?.type === "attention" ? (
                  <AlertCircle size={25} />
                ) : result?.type === "warning" ? (
                  <AlertCircle size={25} />
                ) : (
                  <Brain size={25} />
                )}
              </div>

              <span>
                AI SCREENING
              </span>

            </div>


            {predictionLoading ? (
              <div className="empty-result" role="status">
                <div className="empty-brain"><Activity size={35} /></div>
                <h3>Analyzing selected symptoms</h3>
                <p>The saved Member 3 model is generating its top predictions.</p>
              </div>
            ) : !result ? (

              <div className="empty-result">

                <div className="empty-brain">
                  <Brain size={35} />
                </div>

                <h3>
                  Your result will appear here
                </h3>

                <p>
                  Complete the symptom assessment and
                  click “Analyze Symptoms” to see your
                  preliminary screening result.
                </p>

              </div>

            ) : (

              <div
                className={`result-content ${result.type}`}
              >

                <div className="result-status">

                  {result.type === "normal" ? (
                    <CheckCircle2 size={25} />
                  ) : (
                    <AlertCircle size={25} />
                  )}

                </div>

                <h3>
                  {result.title}
                </h3>

                <p>
                  {result.message}
                </p>

                {result.predictions?.length > 0 && (
                  <div className="model-predictions">
                    {result.predictions.map((prediction) => (
                      <article className="model-prediction" key={prediction.rank}>
                        <div className="model-prediction-heading">
                          <span>{prediction.rank}. {prediction.disease}</span>
                          <strong>{Number(prediction.model_confidence).toFixed(2)}%</strong>
                        </div>
                        <div
                          className="model-score-track"
                          role="progressbar"
                          aria-label={`${prediction.disease} model score`}
                          aria-valuemin="0"
                          aria-valuemax="100"
                          aria-valuenow={Math.min(100, Math.max(0, Number(prediction.model_confidence) || 0))}
                        >
                          <span style={{ width: `${Math.min(100, Math.max(0, Number(prediction.model_confidence) || 0))}%` }} />
                        </div>
                        {prediction.recommended_specialist && (
                          <p className="model-specialist">
                            <Stethoscope size={14} />
                            Recommended specialist: {prediction.recommended_specialist}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}

                {result.unrecognizedSymptoms?.length > 0 && (
                  <p className="disease-api-error">
                    Not recognized by the model: {result.unrecognizedSymptoms.join(", ")}
                  </p>
                )}

              </div>

            )}

          </div>


          {/* HOW IT WORKS */}

          <div className="how-card">

            <div className="how-title">
              <Brain size={18} />
              How it works
            </div>

            <div className="how-step">

              <span>01</span>

              <div>
                <strong>
                  Enter information
                </strong>

                <p>
                  Select symptoms included in the trained model.
                </p>
              </div>

            </div>


            <div className="how-step">

              <span>02</span>

              <div>
                <strong>
                  AI screening
                </strong>

                <p>
                  Your responses are analyzed for patterns.
                </p>
              </div>

            </div>


            <div className="how-step">

              <span>03</span>

              <div>
                <strong>
                  Review result
                </strong>

                <p>
                  Use the result as a health-information guide.
                </p>
              </div>

            </div>

          </div>


          {/* EMERGENCY */}

          <div className="emergency-card">

            <AlertCircle size={19} />

            <div>

              <strong>
                Experiencing severe symptoms?
              </strong>

              <p>
                Seek immediate medical attention for
                serious or rapidly worsening symptoms.
              </p>

            </div>

          </div>

        </aside>

      </div>

    </div>
  );
}


/* =========================
   SYMPTOM COMPONENT
========================= */

function SymptomField({
  icon,
  label,
  checked,
  onChange,
}) {
  return (
    <div className="symptom-field">

      <div className="symptom-label">

        <div className="symptom-icon">
          {icon}
        </div>

        <span>
          {label}
        </span>

      </div>

      <label className="symptom-toggle" aria-label={`${label} present`}>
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
