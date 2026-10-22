from datetime import date, time
from typing import Optional

from pydantic import BaseModel, Field


class MedicationCreate(BaseModel):
    medicine_name: str = Field(..., min_length=1, max_length=200)
    dosage: Optional[str] = Field(default=None, max_length=100)
    frequency: Optional[str] = Field(default=None, max_length=100)
    instructions: Optional[str] = Field(default=None, max_length=500)

    start_date: Optional[date] = None
    end_date: Optional[date] = None

    active: bool = True


class MedicationUpdate(BaseModel):
    medicine_name: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=200
    )

    dosage: Optional[str] = Field(default=None, max_length=100)
    frequency: Optional[str] = Field(default=None, max_length=100)
    instructions: Optional[str] = Field(default=None, max_length=500)

    start_date: Optional[date] = None
    end_date: Optional[date] = None

    active: Optional[bool] = None


class MedicationResponse(BaseModel):
    id: int
    user_id: int

    medicine_name: str
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    instructions: Optional[str] = None

    start_date: Optional[date] = None
    end_date: Optional[date] = None

    active: bool

    class Config:
        from_attributes = True


class ReminderCreate(BaseModel):
    medication_id: int

    reminder_time: time

    days_of_week: Optional[str] = Field(
        default=None,
        max_length=100
    )

    enabled: bool = True


class ReminderUpdate(BaseModel):
    reminder_time: Optional[time] = None
    days_of_week: Optional[str] = Field(
        default=None,
        max_length=100
    )
    enabled: Optional[bool] = None


class ReminderResponse(BaseModel):
    id: int
    medication_id: int
    user_id: int

    reminder_time: time
    days_of_week: Optional[str] = None
    enabled: bool

    class Config:
        from_attributes = True


class InteractionCheckRequest(BaseModel):
    medicines: list[str] = Field(
        ...,
        min_length=2,
        max_length=20
    )


class InteractionItem(BaseModel):
    medicine_1: str
    medicine_2: str
    severity: str
    message: str


class InteractionCheckResponse(BaseModel):
    medicines_checked: list[str]
    interactions_found: list[InteractionItem]
    disclaimer: str