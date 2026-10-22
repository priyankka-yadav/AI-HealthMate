
from pydantic import BaseModel, Field
from typing import Optional


class HospitalSearchRequest(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    radius_meters: int = Field(default=10000, ge=100, le=50000)


class HospitalResponse(BaseModel):
    id: str
    name: str
    address: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    latitude: float
    longitude: float
    distance_km: float


class HospitalSearchResponse(BaseModel):
    count: int
    radius_meters: int
    hospitals: list[HospitalResponse]
