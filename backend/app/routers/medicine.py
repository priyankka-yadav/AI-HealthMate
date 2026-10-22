from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.medicine import Medication, MedicationReminder
from app.models.user import User

from app.routers.auth import get_current_user

from app.schemas.medicine import (
    MedicationCreate,
    MedicationUpdate,
    MedicationResponse,
    ReminderCreate,
    ReminderUpdate,
    ReminderResponse,
    InteractionCheckRequest,
    InteractionCheckResponse
)

from app.services.medicine_service import (
    check_interactions,
    search_medicines
)


router = APIRouter(
    prefix="/api/medicines",
    tags=["Medicine Assistant"]
)


# =========================================================
# MEDICINE SEARCH
# =========================================================

@router.get("/search")
def search_medicine(
    q: str = Query(..., min_length=1, max_length=100),
    current_user: User = Depends(get_current_user)
):
    return {
        "query": q,
        "results": search_medicines(q)
    }


# =========================================================
# INTERACTION CHECK
# =========================================================

@router.post(
    "/check-interactions",
    response_model=InteractionCheckResponse
)
def medicine_interaction_check(
    request: InteractionCheckRequest,
    current_user: User = Depends(get_current_user)
):
    interactions = check_interactions(
        request.medicines
    )

    return {
        "medicines_checked": request.medicines,
        "interactions_found": interactions,
        "disclaimer": (
            "This is an MVP interaction checker and does not contain "
            "a complete medication interaction database. "
            "No interaction found does not mean a medicine combination "
            "is safe. Consult a qualified healthcare professional "
            "or pharmacist before starting, stopping, or combining medicines."
        )
    }


# =========================================================
# CREATE REMINDER
# =========================================================

@router.post(
    "/reminders",
    response_model=ReminderResponse
)
def create_reminder(
    reminder_data: ReminderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    medication = (
        db.query(Medication)
        .filter(
            Medication.id == reminder_data.medication_id,
            Medication.user_id == current_user.id
        )
        .first()
    )

    if not medication:
        raise HTTPException(
            status_code=404,
            detail="Medication not found."
        )

    reminder = MedicationReminder(
        medication_id=medication.id,
        user_id=current_user.id,
        reminder_time=reminder_data.reminder_time,
        days_of_week=reminder_data.days_of_week,
        enabled=reminder_data.enabled
    )

    db.add(reminder)
    db.commit()
    db.refresh(reminder)

    return reminder


# =========================================================
# GET MY REMINDERS
# =========================================================

@router.get(
    "/reminders",
    response_model=List[ReminderResponse]
)
def get_my_reminders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reminders = (
        db.query(MedicationReminder)
        .filter(
            MedicationReminder.user_id == current_user.id
        )
        .order_by(MedicationReminder.reminder_time)
        .all()
    )

    return reminders


# =========================================================
# UPDATE REMINDER
# =========================================================

@router.put(
    "/reminders/{reminder_id}",
    response_model=ReminderResponse
)
def update_reminder(
    reminder_id: int,
    reminder_data: ReminderUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reminder = (
        db.query(MedicationReminder)
        .filter(
            MedicationReminder.id == reminder_id,
            MedicationReminder.user_id == current_user.id
        )
        .first()
    )

    if not reminder:
        raise HTTPException(
            status_code=404,
            detail="Reminder not found."
        )

    update_data = reminder_data.model_dump(
        exclude_unset=True
    )

    for key, value in update_data.items():
        setattr(reminder, key, value)

    db.commit()
    db.refresh(reminder)

    return reminder


# =========================================================
# DELETE REMINDER
# =========================================================

@router.delete("/reminders/{reminder_id}")
def delete_reminder(
    reminder_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reminder = (
        db.query(MedicationReminder)
        .filter(
            MedicationReminder.id == reminder_id,
            MedicationReminder.user_id == current_user.id
        )
        .first()
    )

    if not reminder:
        raise HTTPException(
            status_code=404,
            detail="Reminder not found."
        )

    db.delete(reminder)
    db.commit()

    return {
        "message": "Reminder deleted successfully."
    }


# =========================================================
# ADD MEDICATION
# =========================================================

@router.post(
    "",
    response_model=MedicationResponse
)
def add_medication(
    medication_data: MedicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    medication = Medication(
        user_id=current_user.id,
        medicine_name=medication_data.medicine_name,
        dosage=medication_data.dosage,
        frequency=medication_data.frequency,
        instructions=medication_data.instructions,
        start_date=medication_data.start_date,
        end_date=medication_data.end_date,
        active=medication_data.active
    )

    db.add(medication)
    db.commit()
    db.refresh(medication)

    return medication


# =========================================================
# GET MY MEDICATIONS
# =========================================================

@router.get(
    "",
    response_model=List[MedicationResponse]
)
def get_my_medications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    medications = (
        db.query(Medication)
        .filter(
            Medication.user_id == current_user.id
        )
        .order_by(Medication.id.desc())
        .all()
    )

    return medications


# =========================================================
# GET ONE MEDICATION
# IMPORTANT:
# This dynamic route comes AFTER /reminders and
# /check-interactions so "reminders" is not interpreted
# as a medication_id.
# =========================================================

@router.get(
    "/{medication_id}",
    response_model=MedicationResponse
)
def get_medication(
    medication_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    medication = (
        db.query(Medication)
        .filter(
            Medication.id == medication_id,
            Medication.user_id == current_user.id
        )
        .first()
    )

    if not medication:
        raise HTTPException(
            status_code=404,
            detail="Medication not found."
        )

    return medication


# =========================================================
# UPDATE MEDICATION
# =========================================================

@router.put(
    "/{medication_id}",
    response_model=MedicationResponse
)
def update_medication(
    medication_id: int,
    medication_data: MedicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    medication = (
        db.query(Medication)
        .filter(
            Medication.id == medication_id,
            Medication.user_id == current_user.id
        )
        .first()
    )

    if not medication:
        raise HTTPException(
            status_code=404,
            detail="Medication not found."
        )

    update_data = medication_data.model_dump(
        exclude_unset=True
    )

    for key, value in update_data.items():
        setattr(medication, key, value)

    db.commit()
    db.refresh(medication)

    return medication


# =========================================================
# DELETE MEDICATION
# =========================================================

@router.delete("/{medication_id}")
def delete_medication(
    medication_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    medication = (
        db.query(Medication)
        .filter(
            Medication.id == medication_id,
            Medication.user_id == current_user.id
        )
        .first()
    )

    if not medication:
        raise HTTPException(
            status_code=404,
            detail="Medication not found."
        )

    db.delete(medication)
    db.commit()

    return {
        "message": "Medication deleted successfully."
    }