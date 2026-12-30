import json
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query


PROJECT_ROOT = Path(__file__).resolve().parents[3]
MEDICINE_DATA_PATH = (
    PROJECT_ROOT
    / "Member 4"
    / "medicine-assistant"
    / "src"
    / "data"
    / "medicines.json"
)
with MEDICINE_DATA_PATH.open("r", encoding="utf-8") as data_file:
    MEDICINE_DATA = json.load(data_file)

router = APIRouter(prefix="/api/medicine", tags=["Medicine Assistant"])


@router.get("/health")
def medicine_health():
    return {"status": "ok", "medicine_count": len(MEDICINE_DATA)}


@router.get("/search")
def search_medicine_catalog(q: str = Query(default="")):
    query = q.strip()
    if not query:
        raise HTTPException(status_code=422, detail="Enter a medicine name to search.")
    if len(query) > 100:
        raise HTTPException(
            status_code=422,
            detail="Medicine search must be 100 characters or fewer.",
        )

    results = [
        medicine
        for medicine in MEDICINE_DATA
        if query.lower() in medicine["name"].lower()
    ]
    return {"query": query, "count": len(results), "results": results[:20]}
