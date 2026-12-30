"""Transparent common-condition pattern matching backed by a separate JSON file."""

import json
from pathlib import Path


DEFAULT_RULES_PATH = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "common_diseases"
    / "common_disease_rules.json"
)


def _normalize(value):
    return " ".join(str(value).strip().casefold().replace("_", " ").split())


class CommonDiseasePredictor:
    """Match multi-symptom groups; this class never loads or calls the ML model."""

    def __init__(self, rules_path=DEFAULT_RULES_PATH):
        self.rules_path = Path(rules_path)
        self.rules = json.loads(self.rules_path.read_text(encoding="utf-8"))
        self.symptoms = self.rules["symptoms"]
        self._symptom_lookup = {_normalize(symptom): symptom for symptom in self.symptoms}
        self.conditions = self.rules["conditions"]
        self.sources = {source["id"]: source for source in self.rules["sources"]}
        self._validate_rules()

    def _validate_rules(self):
        if not self.symptoms or not self.conditions:
            raise ValueError("Common disease rules must define symptoms and conditions.")

        if len(self._symptom_lookup) != len(self.symptoms):
            raise ValueError("Common symptom names must be unique after normalization.")

        for condition in self.conditions:
            group_ids = {group["id"] for group in condition["groups"]}
            required = set(condition["required_groups"])
            if len(required) < 2 or not required.issubset(group_ids):
                raise ValueError(
                    f"Condition {condition['id']} must require at least two valid symptom groups."
                )

            required_symptoms = [
                {
                    _normalize(symptom)
                    for symptom in group["any_of"]
                }
                for group in condition["groups"]
                if group["id"] in required
            ]
            for index, symptom_group in enumerate(required_symptoms):
                if any(symptom_group & other for other in required_symptoms[index + 1:]):
                    raise ValueError(
                        f"Condition {condition['id']} reuses a symptom across required groups."
                    )

            for group in condition["groups"]:
                if not group["any_of"]:
                    raise ValueError(f"Condition {condition['id']} has an empty symptom group.")
                unknown = {
                    _normalize(symptom)
                    for symptom in group["any_of"]
                    if _normalize(symptom) not in self._symptom_lookup
                }
                if unknown:
                    raise ValueError(
                        f"Condition {condition['id']} refers to unsupported common symptoms: "
                        f"{', '.join(sorted(unknown))}"
                    )

            missing_sources = set(condition["source_ids"]) - self.sources.keys()
            if missing_sources:
                raise ValueError(
                    f"Condition {condition['id']} references unknown sources: "
                    f"{', '.join(sorted(missing_sources))}"
                )

    def predict(self, selected_symptoms, top_k=3):
        selected = []
        unknown = []
        seen = set()

        for value in selected_symptoms:
            normalized = _normalize(value)
            canonical = self._symptom_lookup.get(normalized)
            if canonical is None:
                unknown.append(str(value))
            elif normalized not in seen:
                selected.append(canonical)
                seen.add(normalized)

        if not selected:
            return {
                "status": "insufficient_information",
                "mode": "common",
                "message": "Select recognized common symptoms. A single symptom is not enough to suggest a condition pattern.",
                "recognized_symptoms": [],
                "unrecognized_symptoms": unknown,
                "matches": [],
            }

        selected_normalized = {_normalize(symptom) for symptom in selected}
        candidates = []

        for condition in self.conditions:
            matched_groups = []
            matched_symptoms = set()

            for group in condition["groups"]:
                group_matches = [
                    self._symptom_lookup[_normalize(symptom)]
                    for symptom in group["any_of"]
                    if _normalize(symptom) in selected_normalized
                ]
                if group_matches:
                    matched_groups.append(group["id"])
                    matched_symptoms.update(group_matches)

            if not set(condition["required_groups"]).issubset(matched_groups):
                continue

            matched_group_set = set(matched_groups)
            coverage = round(100 * len(matched_groups) / len(condition["groups"]), 1)
            source_records = [self.sources[source_id] for source_id in condition["source_ids"]]
            candidates.append({
                "condition_id": condition["id"],
                "condition": condition["name"],
                "summary": condition["summary"],
                "recommended_specialist": condition["specialist"],
                "pattern_coverage_percent": coverage,
                "matched_groups": [
                    group["label"]
                    for group in condition["groups"]
                    if group["id"] in matched_group_set
                ],
                "matched_symptoms": sorted(matched_symptoms),
                "sources": [
                    {"title": source["title"], "organization": source["organization"], "url": source["url"]}
                    for source in source_records
                ],
            })

        candidates.sort(
            key=lambda item: (item["pattern_coverage_percent"], len(item["matched_groups"])),
            reverse=True,
        )

        if not candidates:
            return {
                "status": "insufficient_information",
                "mode": "common",
                "message": "The selected symptoms do not form one of the reviewed multi-symptom patterns. No condition is suggested.",
                "recognized_symptoms": selected,
                "unrecognized_symptoms": unknown,
                "matches": [],
                "disclaimer": self.rules["disclaimer"],
            }

        return {
            "status": "success",
            "mode": "common",
            "message": "These are symptom-pattern overlaps, not diagnoses. Several causes may produce similar symptoms.",
            "recognized_symptoms": selected,
            "unrecognized_symptoms": unknown,
            "matches": candidates[:max(1, min(int(top_k), 3))],
            "disclaimer": self.rules["disclaimer"],
        }
