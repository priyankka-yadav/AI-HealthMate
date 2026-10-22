import json
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.patient_profile import PatientProfile
from app.models.user import User
from app.routers.auth import get_current_user
from app.schemas.auth import normalize_email
from app.schemas.patient_profile import PatientProfileResponse, PatientProfileUpdate


router = APIRouter(prefix="/api/patient", tags=["Patient Profile"])


def _allergies_for_user(user: User) -> list[str]:
    if not user.allergies:
        return []
    try:
        value = json.loads(user.allergies)
        return value if isinstance(value, list) else []
    except (TypeError, json.JSONDecodeError):
        return [item.strip() for item in user.allergies.split(",") if item.strip()]


def _response(profile: PatientProfile | None, user: User) -> dict:
    return {
        "id": profile.id if profile else None,
        "user_id": user.id,
        "name": user.name,
        "email": user.email,
        "date_of_birth": user.date_of_birth,
        "age": profile.age if profile else None,
        "gender": user.gender,
        "phone": user.phone,
        "blood_group": user.blood_group,
        "height": profile.height if profile else None,
        "weight": profile.weight if profile else None,
        "address": profile.address if profile else None,
        "emergency_name": profile.emergency_name if profile else None,
        "emergency_relation": profile.emergency_relation if profile else None,
        "emergency_phone": user.emergency_contact,
        "allergies": _allergies_for_user(user),
        "medical_history": profile.medical_history if profile else None,
        "medications": profile.medications if profile else None,
        "lifestyle": profile.lifestyle if profile else None,
        "additional_notes": profile.additional_notes if profile else None,
    }


@router.get("/profile", response_model=PatientProfileResponse)
def get_patient_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(PatientProfile).filter(
        PatientProfile.user_id == current_user.id
    ).first()
    return _response(profile, current_user)


@router.post(
    "/profile",
    response_model=PatientProfileResponse,
    status_code=201,
)
@router.put("/profile", response_model=PatientProfileResponse)
def upsert_patient_profile(
    profile_data: PatientProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    changes = profile_data.model_dump(exclude_unset=True)
    if "name" in changes and changes["name"] is None:
        raise HTTPException(status_code=422, detail="Name cannot be empty")
    if "email" in changes and changes["email"] is None:
        raise HTTPException(status_code=422, detail="Email cannot be empty")
    if "name" in changes and changes["name"] is not None:
        changes["name"] = changes["name"].strip()
        if not changes["name"]:
            raise HTTPException(status_code=422, detail="Name cannot be empty")
    if "email" in changes and changes["email"] is not None:
        try:
            changes["email"] = normalize_email(changes["email"])
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        duplicate = db.query(User).filter(
            func.lower(User.email) == changes["email"],
            User.id != current_user.id,
        ).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="Email already registered")
    if changes.get("date_of_birth"):
        try:
            date.fromisoformat(changes["date_of_birth"])
        except ValueError as exc:
            raise HTTPException(
                status_code=422,
                detail="Date of birth must use YYYY-MM-DD format.",
            ) from exc

    profile = db.query(PatientProfile).filter(
        PatientProfile.user_id == current_user.id
    ).first()
    if profile is None:
        profile = PatientProfile(
            user_id=current_user.id,
            name=current_user.name,
            age=None,
            gender=current_user.gender,
            phone=current_user.phone,
            blood_group=current_user.blood_group,
        )
        db.add(profile)

    user_field_map = {
        "name": "name",
        "email": "email",
        "date_of_birth": "date_of_birth",
        "gender": "gender",
        "phone": "phone",
        "blood_group": "blood_group",
    }
    profile_field_map = {
        "age": "age",
        "height": "height",
        "weight": "weight",
        "address": "address",
        "emergency_name": "emergency_name",
        "emergency_relation": "emergency_relation",
        "medical_history": "medical_history",
        "medications": "medications",
        "lifestyle": "lifestyle",
        "additional_notes": "additional_notes",
    }
    for input_field, model_field in user_field_map.items():
        if input_field in changes:
            setattr(current_user, model_field, changes[input_field])
    for input_field, model_field in profile_field_map.items():
        if input_field in changes:
            setattr(profile, model_field, changes[input_field])
    if "allergies" in changes and changes["allergies"] is not None:
        current_user.allergies = json.dumps(changes["allergies"], ensure_ascii=False)
    if "emergency_phone" in changes:
        current_user.emergency_contact = changes["emergency_phone"]

    # Keep legacy profile columns aligned for existing backend consumers.
    profile.name = current_user.name
    profile.gender = current_user.gender
    profile.phone = current_user.phone
    profile.blood_group = current_user.blood_group

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email already registered") from exc
    db.refresh(profile)
    db.refresh(current_user)
    return _response(profile, current_user)
