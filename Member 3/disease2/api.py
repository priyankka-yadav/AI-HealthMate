"""Local HTTP API for the existing disease2 predictor."""

import json
import sys
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel


MEMBER3_DIR = Path(__file__).resolve().parents[1]
MEMBER3_SRC_DIR = MEMBER3_DIR / "src"
DISEASE2_DIR = Path(__file__).resolve().parent
STATIC_DIR = DISEASE2_DIR / "static"
METADATA_PATH = DISEASE2_DIR / "models" / "train_test_split_meta.json"
for import_dir in (MEMBER3_SRC_DIR, MEMBER3_DIR):
    resolved_import_dir = str(import_dir)
    if resolved_import_dir not in sys.path:
        sys.path.insert(0, resolved_import_dir)

from disease2.src.predict import DiseasePredictor  # noqa: E402
from disease2.src.common_disease_predictor import CommonDiseasePredictor  # noqa: E402
from specialist_mapping import DISEASE_SPECIALIST  # noqa: E402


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

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

common_predictor = CommonDiseasePredictor()
predictor = None


def get_detailed_predictor():
    """Load the saved ML artifacts only when Detailed mode is requested."""
    global predictor
    if predictor is None:
        predictor = DiseasePredictor()
    return predictor


class PredictionRequest(BaseModel):
    symptoms: list[str]
    mode: Literal["common", "detailed"] = "detailed"


@app.get("/")
def home():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "model_loaded": predictor is not None,
        "common_rules_loaded": True,
    }


@app.get("/api/symptoms")
@app.get("/api/disease/symptoms")
def get_symptoms(mode: Literal["common", "detailed"] = Query("detailed")):
    symptoms = common_predictor.symptoms if mode == "common" else get_detailed_predictor().symptom_list
    return {"mode": mode, "symptoms": symptoms, "categories": {}}


@app.get("/api/presets")
def get_presets():
    # No preset cases are bundled with this disease2 project.
    return {"presets": []}


@app.get("/api/metrics")
def get_metrics():
    try:
        metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=503,
            detail="Verified training metadata is unavailable.",
        ) from exc

    return {
        "evaluation": {
            "accuracy_top1": metadata.get("accuracy"),
            "accuracy_top3": None,
            "accuracy_top5": None,
            "macro_f1": metadata.get("macro_f1"),
            "test_samples_count": metadata.get("test_samples"),
            "num_classes": metadata.get("num_classes"),
        },
        "split_metadata": metadata,
    }


@app.post("/api/predict")
@app.post("/api/disease/predict")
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
            "message": "Select at least 5 different symptoms for Detailed Diseases mode.",
            "top_predictions": [],
        }

    detailed_predictor = get_detailed_predictor()
    recognized, unknown = detailed_predictor.validate_and_map_symptoms(request.symptoms)
    if len(recognized) < 5:
        return {
            "status": "error",
            "mode": "detailed",
            "message": "At least 5 selected symptoms must match the detailed model vocabulary.",
            "recognized_symptoms": recognized,
            "unrecognized_symptoms": unknown,
            "top_predictions": [],
        }

    result = detailed_predictor.predict_disease(request.symptoms, top_k=3)
    result["mode"] = "detailed"

    if result.get("status") == "success":
        for prediction in result["top_predictions"]:
            # Only return a mapped recommendation when this disease has an
            # explicit entry in the existing mapping.
            prediction["recommended_specialist"] = DISEASE_SPECIALIST.get(
                prediction["disease"].strip().lower()
            )

    return result


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
