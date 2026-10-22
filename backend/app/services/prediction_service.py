def predict_disease(symptoms: list[str]):
    """
    Temporary prediction logic.

    This will later be replaced with the actual
    trained ML disease-prediction model.
    """

    symptoms_lower = [symptom.lower().strip() for symptom in symptoms]

    # Temporary test logic
    if "fever" in symptoms_lower and "cough" in symptoms_lower:
        return {
            "disease": "Possible respiratory infection",
            "confidence": 0.70,
            "message": "This is a preliminary prediction. Please consult a healthcare professional."
        }

    if "headache" in symptoms_lower and "nausea" in symptoms_lower:
        return {
            "disease": "Possible migraine",
            "confidence": 0.65,
            "message": "This is a preliminary prediction. Please consult a healthcare professional."
        }

    return {
        "disease": "Unknown",
        "confidence": 0.0,
        "message": "Insufficient symptoms for a prediction."
    }