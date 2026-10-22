from fastapi import APIRouter

from app.schemas.hospital import (
    HospitalSearchRequest,
    HospitalSearchResponse,
)
from app.services.hospital_service import find_nearby_hospitals

router = APIRouter(
    prefix="/api/hospitals",
    tags=["Hospital Finder"],
)


@router.post("/search", response_model=HospitalSearchResponse)
async def search_hospitals(request: HospitalSearchRequest):
    hospitals = await find_nearby_hospitals(
        latitude=request.latitude,
        longitude=request.longitude,
        radius_meters=request.radius_meters,
    )

    return {
        "count": len(hospitals),
        "radius_meters": request.radius_meters,
        "hospitals": hospitals,
    }