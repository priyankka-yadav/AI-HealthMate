from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.patient_profile import PatientProfile
from app.routers.auth import get_current_user
from app.schemas.dashboard import DashboardResponse


router = APIRouter(
    prefix="/api/dashboard",
    tags=["Health Dashboard"]
)


@router.get(
    "",
    response_model=DashboardResponse
)
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(PatientProfile).filter(
        PatientProfile.user_id == current_user.id
    ).first()

    bmi = None

    if (
        profile
        and profile.height
        and profile.weight
        and profile.height > 0
    ):
        height_meters = profile.height / 100
        bmi = profile.weight / (height_meters ** 2)
        bmi = round(bmi, 2)

    return {
        "user": {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email
        },
        "profile": {
            "age": profile.age if profile else None,
            "gender": current_user.gender,
            "blood_group": current_user.blood_group,
            "height": profile.height if profile else None,
            "weight": profile.weight if profile else None,
        },
        "health_summary": {
            "bmi": bmi
        }
    }
