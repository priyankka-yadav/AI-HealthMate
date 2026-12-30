"""Comprehensive evaluation of the saved disease model on its original test split.

This script deliberately loads existing artifacts and does not fit or modify a model.
It writes only evaluation_results_current.json and evaluation_report_current.txt
in the project root. Scores from the one-vs-rest estimators are ranking scores;
they are not presented as calibrated medical probabilities.
"""

from __future__ import annotations

import json
import os
from collections import defaultdict
from datetime import datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    cohen_kappa_score,
    confusion_matrix,
    f1_score,
    hamming_loss,
    matthews_corrcoef,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split


ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "cleaned_dataset" / "cleaned_disease_symptom_dataset.csv"
MODEL_PATH = ROOT / "models" / "disease_prediction_model.pkl"
ENCODER_PATH = ROOT / "models" / "label_encoder.pkl"
META_PATH = ROOT / "models" / "train_test_split_meta.json"
SYMPTOMS_PATH = ROOT / "symptom_list.txt"
JSON_PATH = ROOT / "evaluation_results_current.json"
REPORT_PATH = ROOT / "evaluation_report_current.txt"


def _json_scalar(value):
    return value.item() if isinstance(value, np.generic) else value


def main() -> None:
    # Read the original training recipe before evaluating. This mirrors its float32,
    # fill-zero preprocessing and stratified random split exactly.
    df = pd.read_csv(DATA_PATH)
    with SYMPTOMS_PATH.open("r", encoding="utf-8") as f:
        symptoms = [line.strip() for line in f if line.strip()]
    if not symptoms or len(symptoms) != len(set(symptoms)):
        raise ValueError("Symptom list is empty or contains duplicate feature names.")
    expected_columns = [c for c in df.columns if c != "diseases"]
    if symptoms != expected_columns:
        raise ValueError("symptom_list.txt does not exactly match dataset feature names and order.")
    if "diseases" not in df.columns:
        raise ValueError("Dataset is missing its diseases target column.")

    X = df[symptoms].fillna(0).values.astype(np.float32)
    raw_y = df["diseases"].astype(str).values
    model = joblib.load(MODEL_PATH)
    encoder = joblib.load(ENCODER_PATH)
    y = encoder.transform(raw_y)

    with META_PATH.open("r", encoding="utf-8") as f:
        training_meta = json.load(f)
    n_classes = len(encoder.classes_)
    if len(symptoms) != 377 or n_classes != 413:
        raise ValueError(f"Expected 377 features and 413 classes, got {len(symptoms)} and {n_classes}.")
    if set(map(str, encoder.classes_)) != set(np.unique(raw_y)):
        raise ValueError("Saved label encoder classes differ from dataset labels.")
    if not hasattr(model, "estimators_") or len(model.estimators_) != n_classes:
        raise ValueError("Saved model is not the expected fitted one-vs-rest classifier.")
    if getattr(model, "n_features_in_", None) != len(symptoms):
        raise ValueError("Saved model feature count does not match symptom list.")
    model_classes = np.asarray(model.classes_)
    expected_class_ids = np.arange(n_classes)
    if not np.array_equal(model_classes, expected_class_ids):
        raise ValueError("Model class order does not match LabelEncoder integer class order.")

    all_indices = np.arange(len(y))
    train_idx, test_idx = train_test_split(
        all_indices, test_size=0.20, random_state=42, stratify=y
    )
    if np.intersect1d(train_idx, test_idx).size:
        raise AssertionError("Reconstructed train and test indices overlap.")
    if len(train_idx) != int(training_meta["train_samples"]) or len(test_idx) != int(training_meta["test_samples"]):
        raise ValueError("Reconstructed split sizes differ from saved training metadata.")
    if int(training_meta["random_state"]) != 42:
        raise ValueError("Saved split metadata does not specify random_state=42.")
    X_test, y_test = X[test_idx], y[test_idx]

    # Match the training script's hard predictions for baseline comparability.
    # Independently collect each OvR estimator's positive-class score for ranking.
    y_pred = model.predict(X_test)
    score_columns = []
    score_type = "decision_function"
    for class_id, estimator in enumerate(model.estimators_):
        if hasattr(estimator, "predict_proba"):
            classes = np.asarray(estimator.classes_)
            positives = np.flatnonzero(classes == 1)
            if positives.size != 1:
                raise ValueError(f"OvR estimator {class_id} lacks an unambiguous positive class.")
            score_columns.append(estimator.predict_proba(X_test)[:, positives[0]])
            score_type = "per-estimator positive-class predict_proba ranking scores"
        elif hasattr(estimator, "decision_function"):
            score_columns.append(np.asarray(estimator.decision_function(X_test)).reshape(-1))
        else:
            raise ValueError(f"OvR estimator {class_id} exposes no ranking score method.")
    class_scores = np.column_stack(score_columns)
    if class_scores.shape != (len(y_test), n_classes):
        raise ValueError("Class ranking score matrix dimensions are inconsistent.")
    top_order = np.argsort(-class_scores, axis=1, kind="stable")
    top1_pred = model_classes[top_order[:, 0]]
    if not np.array_equal(top1_pred, y_pred):
        raise ValueError("Top score ranking does not agree with model.predict top-1 classes.")

    metric_functions = {
        "precision": precision_score,
        "recall": recall_score,
        "f1": f1_score,
    }
    metrics = {
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "balanced_accuracy": float(balanced_accuracy_score(y_test, y_pred)),
        "matthews_correlation_coefficient": float(matthews_corrcoef(y_test, y_pred)),
        "cohen_kappa": float(cohen_kappa_score(y_test, y_pred)),
        "hamming_loss": float(hamming_loss(y_test, y_pred)),
        "top_k_accuracy": {
            f"top_{k}": float(np.mean(np.any(top_order[:, :k] == y_test[:, None], axis=1)))
            for k in (1, 3, 5)
        },
        "classification": {
            name: {
                average: float(metric_functions[name](y_test, y_pred, average=average, zero_division=0))
                for average in ("macro", "micro", "weighted")
            }
            for name in ("precision", "recall", "f1")
        },
    }

    labels = expected_class_ids
    cm = confusion_matrix(y_test, y_pred, labels=labels)
    per_class = classification_report(
        y_test,
        y_pred,
        labels=labels,
        target_names=[str(c) for c in encoder.classes_],
        output_dict=True,
        zero_division=0,
    )
    classes_detail = []
    for i, disease in enumerate(encoder.classes_):
        row = per_class[str(disease)]
        classes_detail.append({
            "class_id": i,
            "disease": str(disease),
            "precision": float(row["precision"]),
            "recall": float(row["recall"]),
            "f1": float(row["f1-score"]),
            "support": int(row["support"]),
            "misclassified": int(cm[i].sum() - cm[i, i]),
        })

    # Pair counts combine confusion in both directions while retaining the direction split.
    pairs = defaultdict(lambda: {"total": 0, "first_to_second": 0, "second_to_first": 0})
    for actual, predicted in zip(*np.nonzero(cm - np.diag(np.diag(cm)))):
        a, b = sorted((int(actual), int(predicted)))
        count = int(cm[actual, predicted])
        pairs[(a, b)]["total"] += count
        direction_key = "first_to_second" if actual == a else "second_to_first"
        pairs[(a, b)][direction_key] += count
    most_confused_pairs = [
        {
            "disease_1": str(encoder.classes_[a]),
            "disease_2": str(encoder.classes_[b]),
            "combined_confusions": item["total"],
            "disease_1_predicted_as_disease_2": item["first_to_second"],
            "disease_2_predicted_as_disease_1": item["second_to_first"],
        }
        for (a, b), item in sorted(pairs.items(), key=lambda kv: (-kv[1]["total"], kv[0]))[:20]
    ]

    top_misclassified = []
    for item in sorted(classes_detail, key=lambda c: (-c["misclassified"], c["disease"]))[:10]:
        idx = item["class_id"]
        pred_idx = int(np.argmax(np.where(labels == idx, -1, cm[idx])))
        top_misclassified.append({
            **item,
            "most_common_wrong_prediction": str(encoder.classes_[pred_idx]) if item["misclassified"] else None,
            "count_for_most_common_wrong_prediction": int(cm[idx, pred_idx]) if item["misclassified"] else 0,
        })
    represented = [item for item in classes_detail if item["support"] > 0]
    lowest_recall = sorted(represented, key=lambda c: (c["recall"], c["disease"]))[:20]
    lowest_f1 = sorted(represented, key=lambda c: (c["f1"], c["disease"]))[:20]

    result = {
        "generated_at": datetime.now().astimezone().isoformat(),
        "model": {
            "artifact": str(MODEL_PATH.relative_to(ROOT)),
            "class": f"{type(model).__module__}.{type(model).__name__}",
            "estimator_class": f"{type(model.estimator).__module__}.{type(model.estimator).__name__}",
            "estimator_parameters": model.estimator.get_params(deep=False),
            "label_encoder_artifact": str(ENCODER_PATH.relative_to(ROOT)),
            "class_count": n_classes,
            "feature_count": len(symptoms),
            "prediction_method": "saved model.predict for top-1; OvR positive-class estimator scores for top-k ranking",
            "ranking_score_type": score_type,
            "scores_are_calibrated_probabilities": False,
            "score_columns_map_to_encoder_class_order": True,
        },
        "evaluation": {
            "dataset": str(DATA_PATH.relative_to(ROOT)),
            "dataset_rows": len(df),
            "dataset_target": "diseases",
            "split": "reconstructed original stratified holdout",
            "test_size_fraction": 0.20,
            "random_state": 42,
            "stratified": True,
            "train_samples_reconstructed": len(train_idx),
            "test_samples": len(test_idx),
            "classes_in_dataset": n_classes,
            "classes_represented_in_test": int(np.unique(y_test).size),
            "preprocessing": "dataset columns in symptom_list.txt order; fillna(0); NumPy float32; LabelEncoder loaded from saved artifact",
            "feature_order": symptoms,
            "label_order": [str(c) for c in encoder.classes_],
            "train_test_indices_disjoint": True,
            "test_data_used_for_model_fit": False,
            "training_exposure_verification": "Training script fits only X_train. Saved artifact contains no fit-index provenance; no independent cryptographic proof of artifact provenance is available.",
            "saved_training_metadata": training_meta,
            "baseline_reproduced": {
                "accuracy_expected": 0.8422,
                "accuracy_actual": metrics["accuracy"],
                "macro_f1_expected": 0.8264,
                "macro_f1_actual": metrics["classification"]["f1"]["macro"],
            },
        },
        "sample_counts": {
            "test_samples": len(test_idx),
            "correct": int(np.sum(y_test == y_pred)),
            "incorrect": int(np.sum(y_test != y_pred)),
            "classes_represented": int(np.unique(y_test).size),
        },
        "metrics": metrics,
        "per_class_metrics": classes_detail,
        "confusion_analysis": {
            "matrix_labels_in_order": [str(c) for c in encoder.classes_],
            "matrix_counts_rows_actual_columns_predicted": cm.tolist(),
            "most_frequently_confused_disease_pairs_top_20": most_confused_pairs,
            "most_misclassified_diseases_top_10": top_misclassified,
            "lowest_recall_classes_top_20": lowest_recall,
            "lowest_f1_classes_top_20": lowest_f1,
        },
        "software": {"scikit_learn": sklearn.__version__, "numpy": np.__version__, "pandas": pd.__version__},
        "limitations": [
            "One-vs-rest predict_proba outputs are used only as ranking scores and are not asserted to be calibrated probabilities.",
            "The split is reproducibly reconstructed from the current dataset and training recipe; artifact metadata matches split sizes and random state, but artifact fit-index provenance is not embedded for independent verification.",
        ],
    }
    with JSON_PATH.open("w", encoding="utf-8", newline="\n") as f:
        json.dump(result, f, indent=2, ensure_ascii=False, default=_json_scalar)

    pct = lambda value: f"{value * 100:.4f}%"
    lines = [
        "CURRENT SAVED DISEASE MODEL — COMPREHENSIVE EVALUATION",
        "=" * 66,
        f"Generated: {result['generated_at']}",
        f"Model: {result['model']['class']} using {n_classes} OvR Logistic Regression estimators",
        f"Dataset: {DATA_PATH}",
        "Split: stratified 80/20, random_state=42, reconstructed from the training script",
        f"Samples: {len(test_idx)} test; {len(train_idx)} reconstructed train; {np.unique(y_test).size}/{n_classes} classes represented",
        f"Preprocessing: symptom_list.txt feature order ({len(symptoms)} features), fillna(0), float32; saved LabelEncoder",
        f"Ranking: {score_type}; ranking scores are not calibrated medical probabilities.",
        "",
        "CLASSIFICATION METRICS",
        f"Accuracy: {pct(metrics['accuracy'])}",
        f"Balanced accuracy: {pct(metrics['balanced_accuracy'])}",
        f"MCC: {metrics['matthews_correlation_coefficient']:.6f}",
        f"Cohen's kappa: {metrics['cohen_kappa']:.6f}",
        f"Hamming loss: {metrics['hamming_loss']:.6f}",
        f"Correct / incorrect: {result['sample_counts']['correct']} / {result['sample_counts']['incorrect']}",
        "",
        "TOP-K ACCURACY",
        *(f"Top-{k}: {pct(metrics['top_k_accuracy'][f'top_{k}'])}" for k in (1, 3, 5)),
        "",
        "PRECISION / RECALL / F1",
    ]
    for metric_name, averages in metrics["classification"].items():
        lines.append(f"{metric_name.title()}: " + " | ".join(f"{avg}={pct(value)}" for avg, value in averages.items()))
    lines += ["", "MOST FREQUENTLY CONFUSED DISEASE PAIRS (combined both directions)"]
    for i, pair in enumerate(most_confused_pairs, 1):
        lines.append(f"{i:2}. {pair['disease_1']} ↔ {pair['disease_2']}: {pair['combined_confusions']} (1→2 {pair['disease_1_predicted_as_disease_2']}; 2→1 {pair['disease_2_predicted_as_disease_1']})")
    lines += ["", "10 DISEASES WITH MOST MISCLASSIFIED TEST SAMPLES"]
    for i, item in enumerate(top_misclassified, 1):
        lines.append(f"{i:2}. {item['disease']}: {item['misclassified']} errors / support {item['support']}; most often predicted {item['most_common_wrong_prediction']} ({item['count_for_most_common_wrong_prediction']})")
    lines += ["", "LOWEST RECALL (up to 20 classes)"]
    lines += [f"{item['disease']}: recall={item['recall']:.6f}, F1={item['f1']:.6f}, support={item['support']}" for item in lowest_recall]
    lines += ["", "LOWEST F1 (up to 20 classes)"]
    lines += [f"{item['disease']}: F1={item['f1']:.6f}, recall={item['recall']:.6f}, support={item['support']}" for item in lowest_f1]
    lines += ["", "PER-CLASS METRICS", "Disease | Precision | Recall | F1 | Support | Misclassified"]
    lines += [f"{c['disease']} | {c['precision']:.6f} | {c['recall']:.6f} | {c['f1']:.6f} | {c['support']} | {c['misclassified']}" for c in classes_detail]
    lines += [
        "",
        "CONFUSION MATRIX",
        "Full 413×413 matrix is in evaluation_results_current.json under confusion_analysis; rows are actual labels, columns are predicted labels, in the listed LabelEncoder order.",
        "",
        "BASELINE REPRODUCTION",
        f"Training metadata expected accuracy 84.22%; reproduced: {pct(metrics['accuracy'])}.",
        f"Training metadata expected macro F1 82.64%; reproduced: {pct(metrics['classification']['f1']['macro'])}.",
        "",
        "RELIABILITY NOTES",
        "The saved training script fits only the training portion of this stratified split. Reconstructed train/test indices are disjoint and the metadata counts/random state match.",
        "The model artifact does not store fit-index provenance, so artifact-to-split training exposure cannot be independently proven beyond matching the training script and metadata.",
        f"Runtime scikit-learn version: {sklearn.__version__}; check the artifact's original environment if a version mismatch warning is reported.",
    ]
    REPORT_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Evaluation complete. JSON: {JSON_PATH}")
    print(f"Report: {REPORT_PATH}")
    print(json.dumps({"metrics": metrics, "sample_counts": result["sample_counts"], "top_confusions": most_confused_pairs[:10], "worst_diseases": top_misclassified}, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
