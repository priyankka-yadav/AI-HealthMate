import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.database import Base, engine
from app.models.user import User
from app.models.patient_profile import PatientProfile
from app.models.medicine import Medication, MedicationReminder
from app.models.blood_bank import BloodDonor, BloodBank, BloodRequest
from app.models.medical_document import MedicalDocument


from app.routers.auth import router as auth_router
from app.routers.patient_profile import router as patient_profile_router
from app.routers.dashboard import router as dashboard_router
from app.routers.medical_report import router as medical_report_router
from app.routers.medicine import router as medicine_router
from app.routers.hospital import router as hospital_router
from app.routers.prediction import router as prediction_router
from app.routers.blood_bank import router as blood_bank_router
from app.routers.medical_assistant import router as medical_assistant_router
from app.routers.medical_vault import router as medical_vault_router
from app.routers.disease_api import router as disease_api_router
from app.routers.report_analyzer_api import router as report_analyzer_api_router
from app.routers.medicine_catalog_api import router as medicine_catalog_api_router
from app.routers.service_proxy import router as service_proxy_router

# Keep the newly added vault table migration-managed. The existing startup
# create_all behavior remains for the pre-existing models, while deployments
# must explicitly apply the additive SQL migration for medical_documents.
Base.metadata.create_all(
    bind=engine,
    tables=[table for table in Base.metadata.sorted_tables if table.name != "medical_documents"],
)


app = FastAPI(
    title="AI HealthMate API",
    description="Backend API for AI & ML Based Smart Healthcare Assistant",
    version="1.0.0",
)
frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(patient_profile_router)
app.include_router(dashboard_router)
app.include_router(medical_report_router)
app.include_router(medicine_router)
app.include_router(hospital_router)
app.include_router(prediction_router)
app.include_router(blood_bank_router)
app.include_router(medical_assistant_router)
app.include_router(medical_vault_router)
app.include_router(disease_api_router)
app.include_router(report_analyzer_api_router)
app.include_router(medicine_catalog_api_router)
app.include_router(service_proxy_router)

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "Member 1" / "frontend" / "dist"


@app.get("/")
def root():
    index_file = FRONTEND_DIST / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return {
        "message": "AI HealthMate Backend is running"
    }


@app.get("/{frontend_path:path}", include_in_schema=False)
def serve_frontend(frontend_path: str):
    # API and framework endpoints should never silently return the SPA shell.
    if frontend_path == "api" or frontend_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not Found")

    if not FRONTEND_DIST.is_dir():
        raise HTTPException(status_code=404, detail="Frontend build is not available")

    requested_file = (FRONTEND_DIST / frontend_path).resolve()
    try:
        requested_file.relative_to(FRONTEND_DIST.resolve())
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Not Found") from exc

    if requested_file.is_file():
        return FileResponse(requested_file)

    # A missing asset should stay a 404 instead of being returned as HTML.
    if Path(frontend_path).suffix:
        raise HTTPException(status_code=404, detail="Not Found")

    # Client-side routes such as /dashboard are handled by React Router.
    return FileResponse(FRONTEND_DIST / "index.html")
