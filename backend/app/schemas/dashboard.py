from pydantic import BaseModel
from typing import Optional


class DashboardUser(BaseModel):
    id: int
    name: str
    email: str


class DashboardProfile(BaseModel):
    age: Optional[int] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    height: Optional[float] = None
    weight: Optional[float] = None


class HealthSummary(BaseModel):
    bmi: Optional[float] = None


class DashboardResponse(BaseModel):
    user: DashboardUser
    profile: Optional[DashboardProfile] = None
    health_summary: HealthSummary