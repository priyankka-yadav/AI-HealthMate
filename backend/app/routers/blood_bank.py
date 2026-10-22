
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.blood_bank import BloodBank
from app.schemas.blood_bank import BloodBankResponse

router = APIRouter(
    prefix="/api/blood-bank",
    tags=["Blood Bank"],
)

@router.get("/banks", response_model=list[BloodBankResponse])
def search_banks(
    district: str | None = Query(default=None, min_length=2, max_length=100),
    db: Session = Depends(get_db),
):
    query = db.query(BloodBank)

    if district:
        query = query.filter(BloodBank.city.ilike(district.strip()))

    return query.order_by(BloodBank.name).all()