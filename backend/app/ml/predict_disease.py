import difflib
from pathlib import Path

import joblib
import numpy as np


BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "models"

MODEL_PATH = MODEL_DIR / "disease_prediction_model.pkl"
ENCODER_PATH = MODEL_DIR / "label_encoder.pkl"
PROFILES_PATH = MODEL_DIR / "disease_symptom_profiles.pkl"
SYMPTOM_LIST_PATH = BASE_DIR / "symptom_list.txt"


class DiseasePredictor:
    def __init__(self):
        for path in (MODEL_PATH, ENCODER_PATH, SYMPTOM_LIST_PATH):
            if not path.exists():
                raise FileNotFoundError(f"Required file not found: {path}")

        self.model = joblib.load(MODEL_PATH)
        self.label_encoder = joblib.load(ENCODER_PATH)

        with open(SYMPTOM_LIST_PATH, "r", encoding="utf-8") as file:
            self.symptom_list = [
                line.strip().lower()
                for line in file
                if line.strip()
            ]

        self.symptom_to_idx = {
            symptom.replace("_", " "): index
            for index, symptom in enumerate(self.symptom_list)
        }

        self.classes_ = self.label_encoder.classes_

        self.profiles = (
            joblib.load(PROFILES_PATH)
            if PROFILES_PATH.exists()
            else None
        )

        if not hasattr(self.model, "estimators_"):
            raise TypeError(
                "The loaded model is not a compatible One-vs-Rest model."
            )

        if len(self.model.estimators_) != len(self.classes_):
            raise ValueError(
                "The model and label encoder have different class counts."
            )

        if len(self.symptom_list) != getattr(
            self.model.estimators_[0], "n_features_in_", -1
        ):
            raise ValueError(
                "The symptom list does not match the model's feature count."
            )

    def validate_and_map_symptoms(self, input_symptoms):
        valid = []
        unknown = []
        known_symptoms = list(self.symptom_to_idx.keys())

        for item in input_symptoms:
            cleaned = str(item).strip().lower().replace("_", " ")

            if cleaned in self.symptom_to_idx:
                valid.append(cleaned)
            else:
                matches = difflib.get_close_matches(
                    cleaned, known_symptoms, n=1, cutoff=0.75
                )
                if matches:
                    valid.append(matches[0])
                else:
                    unknown.append(item)

        return list(dict.fromkeys(valid)), unknown

    def get_independent_probabilities(self, feature_vector):
        scores = []

        for estimator in self.model.estimators_:
            probabilities = estimator.predict_proba(feature_vector)[0]
            positive_index = np.flatnonzero(estimator.classes_ == 1)

            if len(positive_index) == 0:
                scores.append(0.0)
            else:
                scores.append(float(probabilities[positive_index[0]]))

        return np.asarray(scores, dtype=float)

    def predict_disease(self, selected_symptoms, top_k=3):
        if not selected_symptoms:
            return {
                "status": "error",
                "message": "Please select at least one symptom.",
                "predictions": [],
            }

        valid, unknown = self.validate_and_map_symptoms(selected_symptoms)

        if not valid:
            return {
                "status": "error",
                "message": "No recognized symptoms found.",
                "unrecognized_symptoms": unknown,
                "predictions": [],
            }

        feature_vector = np.zeros(
            (1, len(self.symptom_list)), dtype=np.float32
        )
        active_indices = []

        for symptom in valid:
            index = self.symptom_to_idx[symptom]
            feature_vector[0, index] = 1
            active_indices.append(index)

        probabilities = self.get_independent_probabilities(feature_vector)
        top_indices = np.argsort(probabilities)[::-1][
            :max(1, min(top_k, len(probabilities)))
        ]

        predictions = []

        for rank, index in enumerate(top_indices, start=1):
            score = float(probabilities[index])
            symptom_match = 0.0

            if self.profiles is not None and index < len(self.profiles):
                symptom_match = float(
                    np.mean(self.profiles[index, active_indices])
                )

            percentage = round(score * 100, 2)
            disease = str(self.classes_[index]).title()

            predictions.append({
                "rank": rank,
                "disease": disease,
                "confidence": percentage,
                "confidence_percentage": f"{percentage:.2f}%",
                "model_confidence": percentage,
                "raw_probability": round(score, 6),
                "symptom_match": round(symptom_match, 4),
            })

        return {
            "status": "success",
            "message": "Possible conditions based on the selected symptoms.",
            "recognized_symptoms": valid,
            "unrecognized_symptoms": unknown,
            "predictions": predictions,
            "disclaimer": (
                "AI-generated estimates only, not a confirmed diagnosis. "
                "Scores may not represent calibrated medical probabilities."
            ),
        }


_predictor = None


def predict_disease(selected_symptoms, top_k=3):
    global _predictor

    if _predictor is None:
        _predictor = DiseasePredictor()

    return _predictor.predict_disease(selected_symptoms, top_k)
