from typing import List


# MVP interaction rules.
#
# IMPORTANT:
# This is NOT a complete drug interaction database.
# "No interaction found" does NOT mean a combination is safe.

INTERACTION_RULES = {
    frozenset(["warfarin", "aspirin"]): {
        "severity": "high",
        "message": (
            "These medicines may increase bleeding risk when used together. "
            "A healthcare professional should review this combination."
        )
    },

    frozenset(["warfarin", "ibuprofen"]): {
        "severity": "high",
        "message": (
            "Ibuprofen may increase bleeding risk with warfarin. "
            "Seek professional medication review before combining them."
        )
    },

    frozenset(["aspirin", "ibuprofen"]): {
        "severity": "moderate",
        "message": (
            "Using aspirin and ibuprofen together may increase gastrointestinal "
            "and bleeding risks."
        )
    },

    frozenset(["sildenafil", "nitroglycerin"]): {
        "severity": "high",
        "message": (
            "These medicines can cause a dangerous drop in blood pressure "
            "when taken together. Professional medical advice is required."
        )
    },

    frozenset(["methotrexate", "trimethoprim"]): {
        "severity": "high",
        "message": (
            "This combination may increase methotrexate toxicity. "
            "It requires professional medication review."
        )
    },

    frozenset(["lisinopril", "potassium"]): {
        "severity": "moderate",
        "message": (
            "Lisinopril and potassium may increase blood potassium levels. "
            "Monitoring may be required."
        )
    }
}


def normalize_medicine_name(name: str) -> str:
    return " ".join(name.lower().strip().split())


def check_interactions(medicines: List[str]) -> List[dict]:
    normalized = [
        normalize_medicine_name(medicine)
        for medicine in medicines
    ]

    results = []

    for i in range(len(normalized)):
        for j in range(i + 1, len(normalized)):

            medicine_1 = normalized[i]
            medicine_2 = normalized[j]

            pair = frozenset([medicine_1, medicine_2])

            if pair in INTERACTION_RULES:
                rule = INTERACTION_RULES[pair]

                results.append({
                    "medicine_1": medicines[i],
                    "medicine_2": medicines[j],
                    "severity": rule["severity"],
                    "message": rule["message"]
                })

    return results


MEDICINE_CATALOG = [
    {
        "name": "Paracetamol",
        "generic_name": "paracetamol",
        "category": "Pain reliever / fever reducer",
        "general_information": (
            "Used for temporary relief of pain and fever."
        )
    },
    {
        "name": "Ibuprofen",
        "generic_name": "ibuprofen",
        "category": "NSAID",
        "general_information": (
            "An anti-inflammatory pain reliever. "
            "It may not be appropriate for everyone."
        )
    },
    {
        "name": "Aspirin",
        "generic_name": "aspirin",
        "category": "NSAID / antiplatelet",
        "general_information": (
            "Used for certain pain and inflammatory conditions and, "
            "under medical supervision, some cardiovascular indications."
        )
    },
    {
        "name": "Warfarin",
        "generic_name": "warfarin",
        "category": "Anticoagulant",
        "general_information": (
            "A prescription anticoagulant used to reduce blood clot formation."
        )
    },
    {
        "name": "Metformin",
        "generic_name": "metformin",
        "category": "Antidiabetic",
        "general_information": (
            "A medicine commonly used to help manage type 2 diabetes."
        )
    },
    {
        "name": "Amoxicillin",
        "generic_name": "amoxicillin",
        "category": "Antibiotic",
        "general_information": (
            "A prescription antibiotic used for certain bacterial infections."
        )
    },
    {
        "name": "Lisinopril",
        "generic_name": "lisinopril",
        "category": "ACE inhibitor",
        "general_information": (
            "A prescription medicine used for conditions including "
            "high blood pressure."
        )
    }
]


def search_medicines(query: str) -> List[dict]:
    query = normalize_medicine_name(query)

    if not query:
        return []

    results = []

    for medicine in MEDICINE_CATALOG:
        searchable_text = " ".join([
            medicine["name"].lower(),
            medicine["generic_name"].lower(),
            medicine["category"].lower()
        ])

        if query in searchable_text:
            results.append(medicine)

    return results