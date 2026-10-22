"""Local HTTP API for the existing disease2 predictor."""

import sys
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


MEMBER3_DIR = Path(__file__).resolve().parents[1]
if str(MEMBER3_DIR) not in sys.path:
    sys.path.insert(0, str(MEMBER3_DIR))

from disease2.src.predict import DiseasePredictor  # noqa: E402
from src.specialist_mapping import DISEASE_SPECIALIST  # noqa: E402


app = FastAPI(title="AI HealthMate Disease Prediction API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

# Load the saved model once when this local API process starts.
predictor = DiseasePredictor()


class PredictionRequest(BaseModel):
    symptoms: list[str]


@app.get("/api/health")
def health():
    return {"status": "ok", "model_loaded": True}


@app.get("/api/disease/symptoms")
def get_symptoms():
    # Preserve the canonical vocabulary entries expected by DiseasePredictor.
    return {"symptoms": predictor.symptom_list}


@app.post("/api/disease/predict")
def predict_disease(request: PredictionRequest):
    result = predictor.predict_disease(request.symptoms, top_k=3)

    if result.get("status") == "success":
        for prediction in result["top_predictions"]:
            # Only return a mapped recommendation when this disease has an
            # explicit entry in the existing mapping.
            prediction["recommended_specialist"] = DISEASE_SPECIALIST.get(
                prediction["disease"].strip().lower()
            )

    return result
