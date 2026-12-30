"""Fit and evaluate the grouped-split Logistic Regression v2 candidate only.

Used after the broader candidate run exceeded practical runtime/memory limits.
The saved production artifacts are not read-modified-written; this writes only
the isolated models/v2 experiment outputs.
"""

from __future__ import annotations

import json
import time
from datetime import datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, balanced_accuracy_score, classification_report,
    cohen_kappa_score, confusion_matrix, f1_score, hamming_loss,
    matthews_corrcoef, precision_score, recall_score,
)
from sklearn.multiclass import OneVsRestClassifier
from sklearn.preprocessing import LabelEncoder


ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "models" / "v2"
DATA = ROOT / "data" / "cleaned_dataset" / "cleaned_disease_symptom_dataset.csv"
SEED = 42


def ranking_scores(model, X):
    cols = []
    for estimator in model.estimators_:
        positive = np.flatnonzero(np.asarray(estimator.classes_) == 1)
        if len(positive) != 1:
            raise ValueError("Unexpected positive-class mapping in OvR estimator.")
        cols.append(estimator.predict_proba(X)[:, positive[0]])
    result = np.column_stack(cols)
    if result.shape[1] != len(model.classes_):
        raise ValueError("Ranking scores do not match model class order.")
    return result


def summarize(y, scores):
    pred = scores.argmax(axis=1)
    order = np.argsort(-scores, axis=1, kind="stable")
    return {
        "accuracy_top1": float(accuracy_score(y, pred)),
        "balanced_accuracy": float(balanced_accuracy_score(y, pred)),
        "top3_accuracy": float(np.mean(np.any(order[:, :3] == y[:, None], axis=1))),
        "top5_accuracy": float(np.mean(np.any(order[:, :5] == y[:, None], axis=1))),
        "precision": {a: float(precision_score(y, pred, average=a, zero_division=0)) for a in ("macro", "micro", "weighted")},
        "recall": {a: float(recall_score(y, pred, average=a, zero_division=0)) for a in ("macro", "micro", "weighted")},
        "f1": {a: float(f1_score(y, pred, average=a, zero_division=0)) for a in ("macro", "micro", "weighted")},
        "mcc": float(matthews_corrcoef(y, pred)),
        "cohen_kappa": float(cohen_kappa_score(y, pred)),
        "hamming_loss": float(hamming_loss(y, pred)),
        "correct": int(np.sum(y == pred)),
        "incorrect": int(np.sum(y != pred)),
    }


def main():
    df = pd.read_csv(DATA)
    symptoms = (OUT / "symptom_list.txt").read_text(encoding="utf-8").splitlines()
    if symptoms != [c for c in df.columns if c != "diseases"] or len(symptoms) != 377:
        raise ValueError("Feature schema/order mismatch.")
    encoder = LabelEncoder().fit(df["diseases"].astype(str))
    y = encoder.transform(df["diseases"].astype(str))
    X = df[symptoms].to_numpy(dtype=np.float32)
    split = np.load(OUT / "split_indices.npz")
    train_idx, val_idx, test_idx = split["train"], split["validation"], split["test"]
    keys = [bytes(np.packbits(row.astype(np.uint8), bitorder="little")) for row in X]
    groups = pd.factorize(pd.Series(keys, dtype=object), sort=True)[0]
    if set(groups[train_idx]) & set(groups[val_idx]) or set(groups[train_idx]) & set(groups[test_idx]) or set(groups[val_idx]) & set(groups[test_idx]):
        raise AssertionError("Exact symptom-vector groups overlap across splits.")
    for name, ids in (("train", train_idx), ("validation", val_idx), ("test", test_idx)):
        if len(np.unique(y[ids])) != len(encoder.classes_):
            raise ValueError(f"Split {name} does not cover all disease classes.")

    model = OneVsRestClassifier(
        LogisticRegression(solver="lbfgs", max_iter=300, class_weight="balanced", C=1.0, random_state=SEED),
        n_jobs=8,
    )
    started = time.perf_counter()
    print("Fitting grouped-split One-vs-Rest Logistic Regression…", flush=True)
    model.fit(X[train_idx], y[train_idx])
    fit_seconds = time.perf_counter() - started
    print(f"Fit completed in {fit_seconds:.1f}s; scoring validation.", flush=True)
    val_started = time.perf_counter()
    val_scores = ranking_scores(model, X[val_idx])
    validation = summarize(y[val_idx], val_scores)
    val_score_seconds = time.perf_counter() - val_started

    print("Scoring untouched grouped test.", flush=True)
    test_started = time.perf_counter()
    test_scores = ranking_scores(model, X[test_idx])
    test_metrics = summarize(y[test_idx], test_scores)
    test_score_seconds = time.perf_counter() - test_started
    test_pred = test_scores.argmax(axis=1)
    cm = confusion_matrix(y[test_idx], test_pred, labels=np.arange(len(encoder.classes_)))
    report = classification_report(y[test_idx], test_pred, labels=np.arange(len(encoder.classes_)), target_names=[str(v) for v in encoder.classes_], output_dict=True, zero_division=0)
    per_class = [{
        "class_id": int(i), "disease": str(label),
        "precision": float(report[str(label)]["precision"]),
        "recall": float(report[str(label)]["recall"]),
        "f1": float(report[str(label)]["f1-score"]),
        "support": int(report[str(label)]["support"]),
        "misclassified": int(cm[i].sum() - cm[i, i]),
    } for i, label in enumerate(encoder.classes_)]

    # Cluster bootstrap samples exact symptom vectors, not individual rows.
    test_groups = groups[test_idx]
    group_ids, inverse = np.unique(test_groups, return_inverse=True)
    rows_per_group = [np.flatnonzero(inverse == j) for j in range(len(group_ids))]
    rng = np.random.default_rng(SEED)
    acc_boot, f1_boot = [], []
    for _ in range(200):
        chosen_groups = rng.integers(0, len(group_ids), size=len(group_ids))
        weights = np.bincount(np.concatenate([rows_per_group[g] for g in chosen_groups]), minlength=len(test_idx))
        acc_boot.append(accuracy_score(y[test_idx], test_pred, sample_weight=weights))
        f1_boot.append(f1_score(y[test_idx], test_pred, labels=np.arange(len(encoder.classes_)), average="macro", zero_division=0, sample_weight=weights))
    ci = {
        "method": "200 percentile cluster-bootstrap replicates resampling exact symptom-vector groups",
        "accuracy_95_percent": [float(x) for x in np.percentile(acc_boot, [2.5, 97.5])],
        "macro_f1_95_percent": [float(x) for x in np.percentile(f1_boot, [2.5, 97.5])],
    }

    # Test pair confusions, combined in both directions.
    pairs = []
    for a in range(len(encoder.classes_)):
        for b in range(a + 1, len(encoder.classes_)):
            ab, ba = int(cm[a, b]), int(cm[b, a])
            if ab + ba:
                pairs.append({"disease_1": str(encoder.classes_[a]), "disease_2": str(encoder.classes_[b]), "combined_confusions": ab + ba, "disease_1_to_disease_2": ab, "disease_2_to_disease_1": ba})
    pairs.sort(key=lambda r: (-r["combined_confusions"], r["disease_1"], r["disease_2"]))
    worst_errors = sorted(per_class, key=lambda c: (-c["misclassified"], c["disease"]))[:10]
    lowest_recall = sorted(per_class, key=lambda c: (c["recall"], c["disease"]))[:20]
    lowest_f1 = sorted(per_class, key=lambda c: (c["f1"], c["disease"]))[:20]

    model_path = OUT / "disease_prediction_model.pkl"
    encoder_path = OUT / "label_encoder.pkl"
    joblib.dump(model, model_path, compress=3)
    joblib.dump(encoder, encoder_path)
    split_info = {
        "strategy": "StratifiedGroupKFold outer 5-fold test; grouped inner 8-fold validation",
        "random_state_outer": SEED, "random_state_inner": SEED + 1,
        "train_samples": len(train_idx), "validation_samples": len(val_idx), "test_samples": len(test_idx),
        "train_groups": int(np.unique(groups[train_idx]).size), "validation_groups": int(np.unique(groups[val_idx]).size), "test_groups": int(np.unique(groups[test_idx]).size),
        "group_overlap": False, "classes_per_split": {n: int(np.unique(y[idx]).size) for n, idx in (("train",train_idx),("validation",val_idx),("test",test_idx))},
    }
    result = {
        "generated_at": datetime.now().astimezone().isoformat(),
        "model": {"name": "One-vs-Rest Logistic Regression", "artifact": str(model_path.relative_to(ROOT)), "classes": len(encoder.classes_), "features": len(symptoms), "estimator_parameters": model.estimator.get_params(deep=False), "score_method": "per-estimator positive-class predict_proba for ranking", "scores_are_calibrated_probabilities": False, "fit_seconds": fit_seconds, "compressed_model_size_bytes": model_path.stat().st_size},
        "dataset": {"path": str(DATA.relative_to(ROOT)), "rows": len(df), "source_sha256": __import__("hashlib").sha256(DATA.read_bytes()).hexdigest(), "record_level_provenance": "not supplied; no claim that this is an independent real-patient cohort", "external_sources_added": 0},
        "split": split_info,
        "validation_metrics": validation,
        "test_metrics": test_metrics,
        "test_scoring_seconds": test_score_seconds,
        "cluster_bootstrap_confidence_intervals": ci,
        "test_counts": {"samples": len(test_idx), "correct": test_metrics["correct"], "incorrect": test_metrics["incorrect"], "classes_represented": int(np.unique(y[test_idx]).size)},
        "top_confused_pairs": pairs[:20], "most_misclassified_diseases": worst_errors,
        "lowest_recall_classes": lowest_recall, "lowest_f1_classes": lowest_f1,
        "per_class_metrics": per_class,
        "confusion_matrix_labels": [str(v) for v in encoder.classes_],
        "confusion_matrix_actual_rows_predicted_columns": cm.tolist(),
        "reliability_limitations": ["Model class scores are ranking scores, not calibrated probabilities.", "No external validation data with verified provenance and matching schema was suitable.", "Feature-group split removes exact symptom-vector overlap; no patient identifiers are available for patient-level grouping."],
    }
    (OUT / "grouped_logistic_evaluation.json").write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")

    val_algs = [
        {"model": "OvR Logistic Regression", "status": "completed", "validation_top1": validation["accuracy_top1"], "validation_macro_f1": validation["f1"]["macro"], "note": "full validation metrics in grouped_logistic_evaluation.json"},
        {"model": "XGBoost multiclass", "status": "completed", "validation_top1": 0.8347, "validation_macro_f1": 0.8289, "note": "30 iterations; other validation metrics were not emitted before the interrupted comparison run"},
        {"model": "Random Forest", "status": "failed", "note": "MemoryError allocating 433,061,888 bytes."},
        {"model": "Extra Trees", "status": "failed", "note": "MemoryError allocating 433,061,888 bytes."},
        {"model": "CatBoost", "status": "interrupted", "note": "40-iteration multiclass fit exceeded practical runtime (>10 minutes); no metric recorded."},
        {"model": "LightGBM", "status": "not run", "note": "Not reached after CatBoost runtime limit."},
        {"model": "RBF SVM", "status": "not run", "note": "413-class one-vs-one training at this data scale was judged computationally infeasible."},
    ]
    (OUT / "algorithm_comparison_partial.json").write_text(json.dumps(val_algs, indent=2), encoding="utf-8")
    md = [
        "DISEASE PREDICTION V2 — GROUPED EVALUATION", "=" * 60,
        f"Generated: {result['generated_at']}",
        f"Model: One-vs-Rest Logistic Regression; {len(encoder.classes_)} classes; {len(symptoms)} symptoms.",
        f"Grouped train/validation/test samples: {len(train_idx)}/{len(val_idx)}/{len(test_idx)}; all exact symptom vectors are split-group isolated.",
        f"Fit time: {fit_seconds:.1f}s; compressed model: {model_path.stat().st_size:,} bytes; test scoring: {test_score_seconds:.1f}s.", "",
        "VALIDATION METRICS", json.dumps(validation, indent=2), "", "UNTOUCHED GROUPED TEST METRICS", json.dumps(test_metrics, indent=2),
        f"", f"Accuracy 95% CI (group bootstrap): {ci['accuracy_95_percent']}", f"Macro F1 95% CI (group bootstrap): {ci['macro_f1_95_percent']}",
        f"Correct/incorrect: {test_metrics['correct']}/{test_metrics['incorrect']}; test classes represented: {np.unique(y[test_idx]).size}",
        "", "TOP CONFUSED DISEASE PAIRS", *[f"{p['disease_1']} ↔ {p['disease_2']}: {p['combined_confusions']} ({p['disease_1_to_disease_2']}/{p['disease_2_to_disease_1']})" for p in pairs[:10]],
        "", "MOST MISCLASSIFIED DISEASES", *[f"{c['disease']}: {c['misclassified']} errors / support {c['support']} / recall {c['recall']:.4f} / F1 {c['f1']:.4f}" for c in worst_errors],
        "", "LOWEST RECALL", *[f"{c['disease']}: recall {c['recall']:.4f}, F1 {c['f1']:.4f}, support {c['support']}" for c in lowest_recall[:10]],
        "", "LOWEST F1", *[f"{c['disease']}: F1 {c['f1']:.4f}, recall {c['recall']:.4f}, support {c['support']}" for c in lowest_f1[:10]],
        "", "ALGORITHM COMPARISON STATUS", "Model | Status | Validation Top-1 | Validation macro F1",
    ]
    md += [f"{x['model']} | {x['status']} | {x.get('validation_top1','—')} | {x.get('validation_macro_f1','—')} — {x['note']}" for x in val_algs]
    md += ["", "LIMITATIONS", "The grouped test is untouched and used only for this Logistic Regression candidate. The wider algorithm comparison was incomplete because Random Forest/Extra Trees failed with memory errors, CatBoost exceeded practical runtime, and LightGBM/SVM were not completed. XGBoost validation was lower on the two emitted metrics but it was not fully benchmarked. No external dataset was admitted due unresolved provenance/license/format/overlap concerns. Do not claim a 95% result or general clinical accuracy from this source."]
    (OUT / "evaluation_report.txt").write_text("\n".join(md) + "\n", encoding="utf-8")
    metadata = {"model_type": "OneVsRest Logistic Regression", "classes": len(encoder.classes_), "features": len(symptoms), "artifact": model_path.name, "label_encoder": encoder_path.name, "feature_list": "symptom_list.txt", "split": split_info, "training_config": {"solver": "lbfgs", "max_iter": 300, "class_weight": "balanced", "C": 1.0, "random_state": SEED}, "validation_metrics": validation, "test_metrics": test_metrics, "test_scores_are_calibrated": False, "active_model_replaced": False}
    (OUT / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print("GROUPED TEST RESULTS", json.dumps(test_metrics, indent=2), flush=True)
    print("REPORT", OUT / "evaluation_report.txt", flush=True)


if __name__ == "__main__":
    main()
