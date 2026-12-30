"""Train isolated, versioned disease-model experiments on a group-held-out split.

No existing dataset, active model, API, or UI artifact is modified. The split
groups exact binary symptom vectors together so identical inputs cannot cross
train/validation/test. This is an exploratory benchmark on the existing source,
whose row-level clinical provenance is not established.
"""

from __future__ import annotations

import hashlib
import json
import os
import tempfile
import time
import warnings
from datetime import datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import ExtraTreesClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score, balanced_accuracy_score, classification_report,
    cohen_kappa_score, confusion_matrix, f1_score, hamming_loss,
    matthews_corrcoef, precision_score, recall_score,
)
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.multiclass import OneVsRestClassifier
from sklearn.preprocessing import LabelEncoder


ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "cleaned_dataset" / "cleaned_disease_symptom_dataset.csv"
RAW = ROOT / "data" / "original_dataset" / "raw_disease_symptom_dataset.csv"
SYMPTOMS = ROOT / "symptom_list.txt"
OUT = ROOT / "models" / "v2"
N_CLASSES = 413
N_FEATURES = 377
SEED = 42


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def score_matrix(model, X: np.ndarray) -> np.ndarray:
    """Return class-ranking scores in integer LabelEncoder order."""
    if isinstance(model, OneVsRestClassifier):
        cols = []
        for estimator in model.estimators_:
            pos = np.flatnonzero(np.asarray(estimator.classes_) == 1)
            if len(pos) != 1:
                raise ValueError("OvR estimator has no unique positive class.")
            cols.append(estimator.predict_proba(X)[:, pos[0]])
        scores = np.column_stack(cols)
    else:
        scores = np.asarray(model.predict_proba(X))
        classes = np.asarray(model.classes_).astype(int)
        if not np.array_equal(classes, np.arange(N_CLASSES)):
            raise ValueError(f"Class order mismatch: {classes[:10]}")
    if scores.shape != (len(X), N_CLASSES):
        raise ValueError(f"Unexpected score dimensions: {scores.shape}")
    return scores


def metrics(y: np.ndarray, scores: np.ndarray) -> dict:
    pred = np.argmax(scores, axis=1)
    order = np.argsort(-scores, axis=1, kind="stable")
    return {
        "accuracy_top1": float(accuracy_score(y, pred)),
        "balanced_accuracy": float(balanced_accuracy_score(y, pred)),
        "top3_accuracy": float(np.mean(np.any(order[:, :3] == y[:, None], axis=1))),
        "top5_accuracy": float(np.mean(np.any(order[:, :5] == y[:, None], axis=1))),
        "precision": {
            a: float(precision_score(y, pred, average=a, zero_division=0))
            for a in ("macro", "micro", "weighted")
        },
        "recall": {
            a: float(recall_score(y, pred, average=a, zero_division=0))
            for a in ("macro", "micro", "weighted")
        },
        "f1": {
            a: float(f1_score(y, pred, average=a, zero_division=0))
            for a in ("macro", "micro", "weighted")
        },
        "mcc": float(matthews_corrcoef(y, pred)),
        "cohen_kappa": float(cohen_kappa_score(y, pred)),
        "hamming_loss": float(hamming_loss(y, pred)),
        "correct": int(np.sum(y == pred)),
        "incorrect": int(np.sum(y != pred)),
    }


def _normalize_rows(scores: np.ndarray) -> np.ndarray:
    # Score normalization is used only to combine model rankings, not as
    # probability calibration or a claim of medical confidence.
    totals = np.maximum(np.sum(np.maximum(scores, 0), axis=1, keepdims=True), 1e-12)
    return np.maximum(scores, 0) / totals


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(DATA)
    with SYMPTOMS.open("r", encoding="utf-8") as stream:
        symptoms = [line.strip() for line in stream if line.strip()]
    if len(symptoms) != N_FEATURES or symptoms != [c for c in df.columns if c != "diseases"]:
        raise ValueError("Feature count/order differs from the verified 377-feature schema.")
    if int(df.isna().sum().sum()) != 0:
        raise ValueError("Unexpected missing values; audit preprocessing before proceeding.")
    X = df[symptoms].to_numpy(dtype=np.float32)
    encoder = LabelEncoder()
    y = encoder.fit_transform(df["diseases"].astype(str).to_numpy())
    if len(encoder.classes_) != N_CLASSES:
        raise ValueError(f"Expected 413 classes, found {len(encoder.classes_)}.")

    # Exact packed bytes, not a lossy/approximate hash, define groups.
    packed = [bytes(np.packbits(row.astype(np.uint8), bitorder="little")) for row in X]
    groups, _ = pd.factorize(pd.Series(packed, dtype=object), sort=True)
    split_file = OUT / "split_indices.npz"
    if split_file.exists():
        saved = np.load(split_file)
        train_idx, val_idx, test_idx = saved["train"], saved["validation"], saved["test"]
    else:
        outer = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=SEED)
        train_val_idx, test_idx = next(outer.split(X, y, groups))
        inner = StratifiedGroupKFold(n_splits=8, shuffle=True, random_state=SEED + 1)
        sub_train, val_local = next(
            inner.split(X[train_val_idx], y[train_val_idx], groups[train_val_idx])
        )
        train_idx = train_val_idx[sub_train]
        val_idx = train_val_idx[val_local]
    if set(groups[train_idx]) & set(groups[val_idx]) or set(groups[train_idx]) & set(groups[test_idx]) or set(groups[val_idx]) & set(groups[test_idx]):
        raise AssertionError("Exact symptom vector leaked across split boundaries.")
    if any(len(np.unique(y[idx])) != N_CLASSES for idx in (train_idx, val_idx, test_idx)):
        raise ValueError("At least one disease is missing from a split; do not report full-class scores.")

    X_train, y_train = X[train_idx], y[train_idx]
    X_val, y_val = X[val_idx], y[val_idx]
    X_test, y_test = X[test_idx], y[test_idx]
    split_info = {
        "strategy": "StratifiedGroupKFold on exact packed symptom-vector groups",
        "random_state_outer": SEED,
        "random_state_inner": SEED + 1,
        "train_samples": len(train_idx), "validation_samples": len(val_idx), "test_samples": len(test_idx),
        "train_groups": int(np.unique(groups[train_idx]).size),
        "validation_groups": int(np.unique(groups[val_idx]).size),
        "test_groups": int(np.unique(groups[test_idx]).size),
        "groups_overlap": False,
        "classes_per_split": {name: int(np.unique(y[idx]).size) for name, idx in (("train", train_idx), ("validation", val_idx), ("test", test_idx))},
    }
    if not split_file.exists():
        np.savez_compressed(split_file, train=train_idx, validation=val_idx, test=test_idx)
    joblib.dump(encoder, OUT / "label_encoder.pkl")
    SYMPTOMS_COPY = OUT / "symptom_list.txt"
    SYMPTOMS_COPY.write_text("\n".join(symptoms) + "\n", encoding="utf-8")

    candidates = []
    # Hyperparameters are conservative starting points; boosting models use
    # validation early stopping. Validation, never the final test, chooses a model.
    configs = [
        ("ovr_logistic_regression", "scikit-learn OneVsRest Logistic Regression", {
            "solver": "lbfgs", "max_iter": 300, "class_weight": "balanced", "C": 1.0,
            "n_jobs": 8, "random_state": SEED,
        }),
        ("random_forest", "scikit-learn Random Forest", {
            "n_estimators": 120, "max_features": "sqrt", "class_weight": "balanced_subsample",
            "n_jobs": 8, "random_state": SEED,
        }),
        ("extra_trees", "scikit-learn Extra Trees", {
            "n_estimators": 180, "max_features": "sqrt", "class_weight": "balanced",
            "n_jobs": 8, "random_state": SEED,
        }),
    ]

    def fit_candidates():
        import gc
        import warnings
        for name, display, params in configs:
            if name == "ovr_logistic_regression":
                base = LogisticRegression(**{k: v for k, v in params.items() if k not in ("n_jobs",)})
                model = OneVsRestClassifier(base, n_jobs=params["n_jobs"])
            elif name == "random_forest":
                model = RandomForestClassifier(**params)
            else:
                model = ExtraTreesClassifier(**params)
            yield name, display, params, model

        # Optional boosted libraries: imported from the isolated temporary
        # package directory only; they are not added to project requirements.
        try:
            from xgboost import XGBClassifier
            params = {"n_estimators": 30, "max_depth": 6, "learning_rate": 0.15,
                      "subsample": 0.8, "colsample_bytree": 0.8, "objective": "multi:softprob",
                      "num_class": N_CLASSES, "eval_metric": "mlogloss", "tree_method": "hist",
                      "n_jobs": 8, "random_state": SEED, "early_stopping_rounds": 5}
            yield "xgboost", "XGBoost multiclass", params, XGBClassifier(**params)
        except Exception as exc:
            candidates.append({"name": "xgboost", "status": "unavailable", "reason": str(exc)})
        try:
            from catboost import CatBoostClassifier
            params = {"iterations": 40, "depth": 6, "learning_rate": 0.15,
                      "loss_function": "MultiClass", "eval_metric": "MultiClass",
                      "thread_count": 8, "random_seed": SEED, "verbose": False,
                      "allow_writing_files": False}
            yield "catboost", "CatBoost multiclass", params, CatBoostClassifier(**params)
        except Exception as exc:
            candidates.append({"name": "catboost", "status": "unavailable", "reason": str(exc)})
        try:
            from lightgbm import LGBMClassifier, early_stopping, log_evaluation
            params = {"n_estimators": 40, "objective": "multiclass", "num_class": N_CLASSES,
                      "learning_rate": 0.15, "num_leaves": 31, "class_weight": "balanced",
                      "n_jobs": 8, "random_state": SEED, "verbosity": -1}
            model = LGBMClassifier(**params)
            model._disease2_fit_callbacks = [early_stopping(5, verbose=False), log_evaluation(0)]
            yield "lightgbm", "LightGBM multiclass", params, model
        except Exception as exc:
            candidates.append({"name": "lightgbm", "status": "unavailable", "reason": str(exc)})

    with tempfile.TemporaryDirectory(prefix="disease2_v2_candidates_") as temp_name:
        temp = Path(temp_name)
        for name, display, params, model in fit_candidates():
            print(f"[fit] {display}", flush=True)
            start = time.perf_counter()
            try:
                fit_kwargs = {}
                if name == "xgboost":
                    fit_kwargs["eval_set"] = [(X_val, y_val)]
                    fit_kwargs["verbose"] = False
                elif name == "catboost":
                    fit_kwargs["eval_set"] = (X_val, y_val)
                    fit_kwargs["early_stopping_rounds"] = 5
                    fit_kwargs["verbose"] = False
                elif name == "lightgbm":
                    fit_kwargs["eval_set"] = [(X_val, y_val)]
                    fit_kwargs["callbacks"] = model._disease2_fit_callbacks
                    delattr(model, "_disease2_fit_callbacks")
                with warnings.catch_warnings(record=True) as fit_warnings:
                    warnings.simplefilter("always")
                    model.fit(X_train, y_train, **fit_kwargs)
                fit_seconds = time.perf_counter() - start
                inference_start = time.perf_counter()
                val_scores = score_matrix(model, X_val)
                inference_seconds = time.perf_counter() - inference_start
                val_metrics = metrics(y_val, val_scores)
                temp_model = temp / f"{name}.joblib"
                joblib.dump(model, temp_model, compress=3)
                model_size = temp_model.stat().st_size
                candidates.append({
                    "name": name, "display_name": display, "status": "completed",
                    "parameters": params, "validation_metrics": val_metrics,
                    "fit_seconds": fit_seconds,
                    "validation_scoring_seconds": inference_seconds,
                    "inference_ms_per_sample": inference_seconds * 1000 / len(X_val),
                    "serialized_model_size_bytes": model_size,
                    "warnings": [str(w.message) for w in fit_warnings[:10]],
                    "temp_model_path": str(temp_model),
                })
                print(f"[done] {name} val_acc={val_metrics['accuracy_top1']:.4f} val_macro_f1={val_metrics['f1']['macro']:.4f} fit={fit_seconds:.1f}s", flush=True)
            except Exception as exc:
                candidates.append({"name": name, "display_name": display, "status": "failed", "reason": repr(exc)})
                print(f"[failed] {name}: {exc!r}", flush=True)
            del model
            import gc
            gc.collect()

        completed = [c for c in candidates if c.get("status") == "completed"]
        if not completed:
            raise RuntimeError("No experiment model completed successfully.")
        selection_metrics = ("accuracy_top1", "balanced_accuracy", "top3_accuracy", "top5_accuracy", "macro_f1")
        for m in selection_metrics:
            for item in completed:
                item.setdefault("selection_ranks", {})[m] = None
            metric_value = lambda z: z["validation_metrics"]["f1"]["macro"] if m == "macro_f1" else z["validation_metrics"][m]
            ordered = sorted(completed, key=lambda z: (-metric_value(z), z["name"]))
            for rank, item in enumerate(ordered, 1):
                item["selection_ranks"][m] = rank
        for item in completed:
            item["selection_mean_rank"] = float(np.mean(list(item["selection_ranks"].values())))
        completed.sort(key=lambda c: (c["selection_mean_rank"], -c["validation_metrics"]["f1"]["macro"], c["name"]))

        # Evaluate a score-averaging ensemble of the top two validation models.
        selected_name = completed[0]["name"]
        selection_detail = {"criterion": "lowest mean validation rank across top-1, balanced accuracy, top-3, top-5 and macro F1", "selected_single_model": selected_name}
        if len(completed) >= 2:
            top_two = completed[:2]
            loaded = [joblib.load(item["temp_model_path"]) for item in top_two]
            s0 = _normalize_rows(score_matrix(loaded[0], X_val))
            s1 = _normalize_rows(score_matrix(loaded[1], X_val))
            ensemble_val = metrics(y_val, (s0 + s1) / 2)
            ensemble_item = {
                "name": "score_average_ensemble_top2", "display_name": "Top-2 score-average ensemble",
                "status": "completed", "components": [x["name"] for x in top_two],
                "validation_metrics": ensemble_val,
                "note": "Equal-weight average of per-row-normalized ranking scores; not calibrated probabilities.",
                "selection_ranks": {},
            }
            selection_pool = completed + [ensemble_item]
            for m in selection_metrics:
                metric_value = lambda z: z["validation_metrics"]["f1"]["macro"] if m == "macro_f1" else z["validation_metrics"][m]
                ordered = sorted(selection_pool, key=lambda z: (-metric_value(z), z["name"]))
                for rank, item in enumerate(ordered, 1):
                    item["selection_ranks"][m] = rank
            for item in selection_pool:
                item["selection_mean_rank"] = float(np.mean(list(item["selection_ranks"].values())))
            winner = min(selection_pool, key=lambda z: (z["selection_mean_rank"], -z["validation_metrics"]["f1"]["macro"], z["name"]))
            selected_name = winner["name"]
            selection_detail["top2_ensemble_mean_rank"] = ensemble_item["selection_mean_rank"]
            selection_detail["selected_single_model"] = selected_name if selected_name != "score_average_ensemble_top2" else None
            if selected_name == "score_average_ensemble_top2":
                selection_detail["selected_ensemble_components"] = [x["name"] for x in top_two]
            candidates.append(ensemble_item)
        # Fit selected single candidate on training only (already fitted).
        if selected_name != "score_average_ensemble_top2":
            chosen = next(x for x in completed if x["name"] == selected_name)
            selected_model = joblib.load(chosen["temp_model_path"])
            test_start = time.perf_counter()
            test_scores = score_matrix(selected_model, X_test)
            test_seconds = time.perf_counter() - test_start
            selected_components = [{"name": selected_name, "model": selected_model}]
        else:
            selected_model = None
            chosen = next(x for x in candidates if x["name"] == "score_average_ensemble_top2")
            names = chosen["components"]
            selected_components = [{"name": n, "model": joblib.load(next(x["temp_model_path"] for x in completed if x["name"] == n))} for n in names]
            test_start = time.perf_counter()
            scores = [_normalize_rows(score_matrix(x["model"], X_test)) for x in selected_components]
            test_scores = sum(scores) / len(scores)
            test_seconds = time.perf_counter() - test_start
        test_metrics = metrics(y_test, test_scores)
        test_pred = np.argmax(test_scores, axis=1)
        cm = confusion_matrix(y_test, test_pred, labels=np.arange(N_CLASSES))
        per_class = classification_report(y_test, test_pred, labels=np.arange(N_CLASSES), target_names=[str(x) for x in encoder.classes_], output_dict=True, zero_division=0)
        per_class_rows = [{
            "class_id": int(i), "disease": str(label),
            "precision": float(per_class[str(label)]["precision"]),
            "recall": float(per_class[str(label)]["recall"]),
            "f1": float(per_class[str(label)]["f1-score"]),
            "support": int(per_class[str(label)]["support"]),
            "misclassified": int(cm[i].sum() - cm[i, i]),
        } for i, label in enumerate(encoder.classes_)]

        # Cluster bootstrap confidence intervals by held-out symptom-vector group.
        test_groups = groups[test_idx]
        group_ids, inverse = np.unique(test_groups, return_inverse=True)
        rows_by_group = [np.flatnonzero(inverse == i) for i in range(len(group_ids))]
        rng = np.random.default_rng(SEED)
        acc_samples, f1_samples = [], []
        for _ in range(200):
            draws = rng.integers(0, len(group_ids), size=len(group_ids))
            weights = np.bincount(np.concatenate([rows_by_group[g] for g in draws]), minlength=len(y_test))
            acc_samples.append(accuracy_score(y_test, test_pred, sample_weight=weights))
            f1_samples.append(f1_score(y_test, test_pred, average="macro", labels=np.arange(N_CLASSES), zero_division=0, sample_weight=weights))
        ci = {
            "method": "200 cluster bootstrap replicates resampling held-out exact symptom-vector groups",
            "accuracy_95_percentile": [float(x) for x in np.percentile(acc_samples, [2.5, 97.5])],
            "macro_f1_95_percentile": [float(x) for x in np.percentile(f1_samples, [2.5, 97.5])],
        }

        artifact_path = OUT / "disease_prediction_model.pkl"
        if selected_name != "score_average_ensemble_top2":
            joblib.dump(selected_model, artifact_path, compress=3)
            artifact_model_type = f"{type(selected_model).__module__}.{type(selected_model).__name__}"
        else:
            # An ensemble cannot be dropped into the existing API unchanged. Save
            # its components and a declarative score-combination manifest instead.
            for component in selected_components:
                joblib.dump(component["model"], OUT / f"component_{component['name']}.pkl", compress=3)
                artifact_path = OUT / "ensemble_manifest.json"
                artifact_path.write_text(json.dumps({"strategy": "equal average of per-row-normalized class ranking scores", "components": [x["name"] for x in selected_components], "class_order": [str(x) for x in encoder.classes_], "probability_calibration": False}, indent=2), encoding="utf-8")
            artifact_model_type = "versioned score-average ensemble components (requires a compatibility adapter)"

    # Files are emitted only after validation-based selection and final test evaluation.
    provenance = {
        "accepted_external_sources": [],
        "source_dataset": str(DATA.relative_to(ROOT)),
        "source_raw_dataset": str(RAW.relative_to(ROOT)),
        "raw_sha256": sha256(RAW), "cleaned_sha256": sha256(DATA),
        "source_record_level_provenance": "not available in supplied files; do not interpret as a verified independent clinical cohort",
        "external_dataset_decision": "No external source admitted: candidate formats, source-level licensing, provenance, or duplicate independence were insufficiently verified.",
        "no_synthetic_or_resampled_rows_added": True,
    }
    config = {
        "seed": SEED, "grouping": "exact 377-bit symptom vector", "selection": selection_detail,
        "split": split_info, "candidate_configurations": {x[0]: x[2] for x in configs},
        "algorithms_not_run": {
            "svm_rbf": "Not feasible at this scale with 413-class one-vs-one SVC and 129k+ training rows; no misleading small-subset result substituted.",
        },
        "resampling": "None. Synthetic oversampling was avoided because it can create unverified symptom combinations.",
        "calibration": "Not performed; no separate calibration data partition was reserved and class scores are ranking outputs.",
    }
    (OUT / "dataset_provenance.json").write_text(json.dumps(provenance, indent=2), encoding="utf-8")
    (OUT / "training_config.json").write_text(json.dumps(config, indent=2, default=str), encoding="utf-8")
    result = {
        "generated_at": datetime.now().astimezone().isoformat(),
        "model": {"selected": selected_name, "artifact_type": artifact_model_type, "artifact": str(artifact_path.relative_to(ROOT)) if artifact_path else None, "classes": N_CLASSES, "features": N_FEATURES, "score_semantics": "class-ranking scores; not calibrated medical probabilities"},
        "dataset": provenance, "split": split_info, "model_selection": selection_detail,
        "validation_comparison": [{k: v for k, v in item.items() if k != "temp_model_path"} for item in candidates],
        "final_untouched_test_metrics_selected_model_only": test_metrics,
        "final_test_sample_count": len(y_test),
        "final_test_cluster_bootstrap_confidence_intervals": ci,
        "final_test_per_class_metrics": per_class_rows,
        "final_test_confusion_matrix_labels": [str(x) for x in encoder.classes_],
        "final_test_confusion_matrix_actual_rows_predicted_columns": cm.tolist(),
        "selected_model_test_scoring_seconds": test_seconds,
        "final_test_confusion_top_pairs": [],
        "limitations": [
            "All model selection used validation metrics only; the held-out grouped test is evaluated only for the selected candidate.",
            "The data source has no verified patient-level provenance; exact symptom-pattern grouping reduces pattern leakage but cannot establish clinical generalization.",
            "External validation was not possible because reviewed sources were not sufficiently compatible/licensed/provenanced for safe ingestion.",
            "The baseline random split and this grouped split are different evaluation protocols; their scores are not directly comparable as a causal model improvement.",
        ],
    }
    # Rank final test confusions as unordered disease pairs with directional counts.
    pair_rows = []
    for a in range(N_CLASSES):
        for b in range(a + 1, N_CLASSES):
            d1, d2 = int(cm[a, b]), int(cm[b, a])
            if d1 + d2:
                pair_rows.append((d1 + d2, a, b, d1, d2))
    result["final_test_confusion_top_pairs"] = [{
        "disease_1": str(encoder.classes_[a]), "disease_2": str(encoder.classes_[b]),
        "combined_confusions": total, "disease_1_to_disease_2": d1, "disease_2_to_disease_1": d2,
    } for total, a, b, d1, d2 in sorted(pair_rows, key=lambda q: (-q[0], q[1], q[2]))[:20]]
    (OUT / "evaluation_results.json").write_text(json.dumps(result, indent=2, ensure_ascii=False, default=lambda x: x.item() if isinstance(x, np.generic) else x), encoding="utf-8")

    report = [
        "DISEASE MODEL V2 — GROUPED EXPERIMENT REPORT", "=" * 64,
        f"Generated: {result['generated_at']}",
        f"Dataset rows={len(df)}, classes={N_CLASSES}, features={N_FEATURES}",
        f"Grouped split train/validation/test={len(train_idx)}/{len(val_idx)}/{len(test_idx)}; no exact symptom vector crosses partitions.",
        "Selection uses validation only. Final test is not used to tune or select.", "",
        "VALIDATION COMPARISON (higher is better unless noted)",
        "Model | status | Top-1 | Balanced acc | Macro P/R/F1 | Top-3 | Top-5 | Fit sec | Size bytes",
    ]
    for item in candidates:
        if item.get("status") != "completed":
            report.append(f"{item.get('name')} | {item.get('status')} | {item.get('reason','')}")
            continue
        m=item["validation_metrics"]
        report.append(f"{item['name']} | completed | {m['accuracy_top1']:.5f} | {m['balanced_accuracy']:.5f} | {m['precision']['macro']:.5f}/{m['recall']['macro']:.5f}/{m['f1']['macro']:.5f} | {m['top3_accuracy']:.5f} | {m['top5_accuracy']:.5f} | {item.get('fit_seconds','ensemble') } | {item.get('serialized_model_size_bytes','n/a')}")
    report += ["", "SELECTED CANDIDATE — UNTOUCHED GROUPED TEST", f"Selected by validation: {selected_name}"]
    for k,v in test_metrics.items():
        if isinstance(v,dict): report.append(f"{k}: {json.dumps(v, sort_keys=True)}")
        else: report.append(f"{k}: {v}")
    report += [f"Accuracy 95% group-bootstrap CI: {ci['accuracy_95_percentile']}", f"Macro F1 95% group-bootstrap CI: {ci['macro_f1_95_percentile']}", "", "Most confused disease pairs:"]
    report += [f"{p['disease_1']} ↔ {p['disease_2']}: {p['combined_confusions']} (directions {p['disease_1_to_disease_2']}/{p['disease_2_to_disease_1']})" for p in result['final_test_confusion_top_pairs'][:10]]
    report += ["", "Per-class precision, recall, F1, support and errors are in evaluation_results.json.", "", "LIMITATIONS", *[f"- {x}" for x in result["limitations"]], "- RBF SVM was not run: its 413-class one-vs-one training cost at this sample size is impractical.", "- No probability calibration was performed. Model scores must not be presented as calibrated clinical probabilities."]
    (OUT / "evaluation_report.txt").write_text("\n".join(report)+"\n", encoding="utf-8")
    meta={"selected_model":selected_name,"artifact_type":artifact_model_type,"class_count":N_CLASSES,"feature_count":N_FEATURES,"split":split_info,"training_config":"training_config.json","evaluation_results":"evaluation_results.json","source_provenance":"dataset_provenance.json","generated_at":result["generated_at"]}
    (OUT / "metadata.json").write_text(json.dumps(meta,indent=2),encoding="utf-8")
    print(f"SELECTED {selected_name}",flush=True)
    print(json.dumps({"test_metrics":test_metrics,"bootstrap_ci":ci,"artifact":str(artifact_path) if artifact_path else None},indent=2),flush=True)
    print(f"Report written to {OUT / 'evaluation_report.txt'}",flush=True)


if __name__ == "__main__":
    main()
