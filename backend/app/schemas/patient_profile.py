from pydantic import BaseModel, Field
from typing import Optional


class PatientProfileCreate(BaseModel):
    name: str
    age: Optional[int] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    blood_group: Optional[str] = None
    height: Optional[float] = None
    weight: Optional[float] = None


class PatientProfileUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    email: Optional[str] = Field(default=None, min_length=5, max_length=255)
    date_of_birth: Optional[str] = Field(default=None, max_length=20)
    age: Optional[int] = Field(default=None, ge=0, le=130)
    gender: Optional[str] = Field(default=None, max_length=30)
    phone: Optional[str] = Field(default=None, max_length=20)
    blood_group: Optional[str] = Field(default=None, max_length=5)
    height: Optional[float] = Field(default=None, gt=0, le=300)
    weight: Optional[float] = Field(default=None, gt=0, le=1000)
    address: Optional[str] = Field(default=None, max_length=2000)
    emergency_name: Optional[str] = Field(default=None, max_length=200)
    emergency_relation: Optional[str] = Field(default=None, max_length=100)
    emergency_phone: Optional[str] = Field(default=None, max_length=20)
    allergies: Optional[list[str]] = Field(default=None, max_length=50)
    medical_history: Optional[str] = Field(default=None, max_length=10000)
    medications: Optional[str] = Field(default=None, max_length=10000)
    lifestyle: Optional[str] = Field(default=None, max_length=10000)
    additional_notes: Optional[str] = Field(default=None, max_length=10000)


class PatientProfileResponse(BaseModel):
    id: Optional[int] = None
    user_id: int
    name: str
    email: str
    date_of_birth: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    phone: Optional[str] = None
    blood_group: Optional[str] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    address: Optional[str] = None
    emergency_name: Optional[str] = None
    emergency_relation: Optional[str] = None
    emergency_phone: Optional[str] = None
    allergies: list[str] = Field(default_factory=list)
    medical_history: Optional[str] = None
    medications: Optional[str] = None
    lifestyle: Optional[str] = None
    additional_notes: Optional[str] = None

    class Config:
        from_attributes = True
