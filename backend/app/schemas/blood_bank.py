from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


BloodGroup = Literal[
    "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"
]


class DonorCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    blood_group: BloodGroup
    city: str = Field(min_length=2, max_length=100)
    area: Optional[str] = Field(default=None, max_length=150)
    phone: str = Field(min_length=7, max_length=100)
    available: bool = True
    consent_to_contact: bool

    @field_validator("consent_to_contact")
    @classmethod
    def require_consent(cls, value):
        if not value:
            raise ValueError("Donor consent is required.")
        return value


class DonorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    blood_group: str
    city: str
    area: Optional[str] = None
    phone: str
    available: bool


class BloodBankCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    city: str = Field(min_length=2, max_length=100)
    address: str = Field(min_length=3, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=100)


class BloodBankResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    city: str
    address: str
    phone: Optional[str] = None
    verified: bool


class BloodRequestCreate(BaseModel):
    requester_name: str = Field(min_length=2, max_length=100)
    contact_phone: str = Field(min_length=7, max_length=100)
    blood_group: BloodGroup
    city: str = Field(min_length=2, max_length=100)
    hospital_name: str = Field(min_length=2, max_length=150)
    units_needed: int = Field(default=1, ge=1, le=20)
    urgency: Literal["normal", "urgent", "emergency"] = "normal"
    details: Optional[str] = Field(default=None, max_length=1000)


class BloodRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    requester_name: str
    blood_group: str
    city: str
    hospital_name: str
    units_needed: int
    urgency: str
    status: str
    created_at: Optional[datetime] = None