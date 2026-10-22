from pathlib import Path
import joblib

from app.ml.symptom_processor import prepare_input
from app.ml.specialist_recommendation import get_specialist_recommendation


BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "disease_prediction_model_new.pkl"
ENCODER_PATH = BASE_DIR / "models" / "disease_label_encoder_new.pkl"


model = joblib.load(MODEL_PATH)
encoder = joblib.load(ENCODER_PATH)


def predict_disease(selected_symptoms, top_k=3):

    if len(selected_symptoms) < 2:
        return {
            "status": "insufficient_symptoms",
            "message": "Please select at least 2 symptoms.",
            "predictions": []
        }

    input_data, valid_symptoms = prepare_input(
        selected_symptoms
    )

    if len(valid_symptoms) < 2:
        return {
            "status": "insufficient_symptoms",
            "message": "Please select at least 2 valid symptoms.",
            "predictions": []
        }

    probabilities = model.predict_proba(input_data)[0]

    top_indices = probabilities.argsort()[-top_k:][::-1]

    predictions = []

    for index in top_indices:

        disease = encoder.inverse_transform([index])[0]

        confidence = probabilities[index] * 100

        specialist = get_specialist_recommendation(
            disease
        )

        predictions.append({
            "disease": disease,
            "confidence": round(confidence, 2),
            "recommended_specialist":
                specialist["recommended_specialist"]
        })

    highest_confidence = predictions[0]["confidence"]

    if highest_confidence < 5:

        status = "low_confidence"

        message = (
            "Prediction confidence is low. "
            "Please select more symptoms or consult "
            "a healthcare professional."
        )

    else:

        status = "success"

        message = (
            "Possible conditions based on the "
            "selected symptoms."
        )

    return {
        "status": status,
        "message": message,
        "predictions": predictions
    }