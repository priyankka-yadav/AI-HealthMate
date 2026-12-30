import sys
from pathlib import Path

from typing import Literal

from fastapi import APIRouter, Query
from pydantic import BaseModel


PROJECT_ROOT = Path(__file__).resolve().parents[3]
MEMBER3_ROOT = PROJECT_ROOT / "Member 3"
for import_path in (MEMBER3_ROOT / "src", MEMBER3_ROOT):
    resolved = str(import_path)
    if resolved not in sys.path:
        sys.path.insert(0, resolved)

from disease2.src.predict import DiseasePredictor  # noqa: E402
from disease2.src.common_disease_predictor import CommonDiseasePredictor  # noqa: E402
from specialist_mapping import DISEASE_SPECIALIST  # noqa: E402


router = APIRouter(prefix="/api/disease", tags=["Disease Prediction"])
predictor = DiseasePredictor()
common_predictor = CommonDiseasePredictor()


class PredictionRequest(BaseModel):
    symptoms: list[str]
    mode: Literal["common", "detailed"] = "detailed"


@router.get("/health")
def disease_health():
    return {"status": "ok", "model_loaded": True}


@router.get("/symptoms")
def get_disease_symptoms(mode: Literal["common", "detailed"] = Query("detailed")):
    symptoms = common_predictor.symptoms if mode == "common" else predictor.symptom_list
    return {"mode": mode, "symptoms": symptoms}


@router.post("/predict")
def predict_disease(request: PredictionRequest):
    if request.mode == "common":
        return common_predictor.predict(request.symptoms, top_k=3)

    normalized_symptoms = {
        " ".join(str(symptom).strip().casefold().replace("_", " ").split())
        for symptom in request.symptoms
        if str(symptom).strip()
    }
    if len(normalized_symptoms) < 5:
        return {
            "status": "error",
            "mode": "detailed",
            "message": "Select at least 5 different symptoms for Uncommon Disease mode.",
            "top_predictions": [],
        }

    recognized, unknown = predictor.validate_and_map_symptoms(request.symptoms)
    if len(recognized) < 5:
        return {
            "status": "error",
            "mode": "detailed",
            "message": "At least 5 selected symptoms must match the detailed model vocabulary.",
            "recognized_symptoms": recognized,
            "unrecognized_symptoms": unknown,
            "top_predictions": [],
        }

    result = predictor.predict_disease(request.symptoms, top_k=3)
    result["mode"] = "detailed"
    if result.get("status") == "success":
        for prediction in result["top_predictions"]:
            prediction["recommended_specialist"] = DISEASE_SPECIALIST.get(
                prediction["disease"].strip().lower()
            )
    return result
