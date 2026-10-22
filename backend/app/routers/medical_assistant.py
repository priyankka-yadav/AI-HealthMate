
from pathlib import Path
import json

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(
    prefix="/api/medical-assistant",
    tags=["Medical Assistant"],
)

DATA_FILE = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "medicines.json"
)

with DATA_FILE.open("r", encoding="utf-8") as file:
    MEDICINES = json.load(file)


@router.get("/medicines")
def search_medicines(
    search: str | None = Query(
        default=None,
        min_length=1,
        max_length=100,
    ),
):
    """Search medicines by name."""

    if not search:
        return MEDICINES

    search_text = search.strip().casefold()

    return [
        medicine
        for medicine in MEDICINES
        if search_text in medicine.get("name", "").casefold()
    ]


@router.get("/medicines/{medicine_name}")
def get_medicine(medicine_name: str):
    """Get a medicine by its exact name."""

    target = medicine_name.strip().casefold()

    for medicine in MEDICINES:
        if medicine.get("name", "").strip().casefold() == target:
            return medicine

    raise HTTPException(
        status_code=404,
        detail="Medicine not found",
    )
