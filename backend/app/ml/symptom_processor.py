from pathlib import Path
import pandas as pd


BASE_DIR = Path(__file__).resolve().parent

DATA_PATH = BASE_DIR / "datasets" / "processed" / "train_new.csv"


def get_symptom_list():
    """Return all symptoms known by the trained model."""
    df = pd.read_csv(DATA_PATH)

    return [
        col
        for col in df.columns
        if col != "disease"
    ]


def prepare_input(selected_symptoms):
    """
    Convert selected symptoms into the 0/1 format
    expected by the ML model.
    """

    symptoms = get_symptom_list()

    input_data = pd.DataFrame(
        0,
        index=[0],
        columns=symptoms
    )

    valid_symptoms = []

    for symptom in selected_symptoms:

        if symptom in symptoms:
            input_data.loc[0, symptom] = 1
            valid_symptoms.append(symptom)

    return input_data, valid_symptoms