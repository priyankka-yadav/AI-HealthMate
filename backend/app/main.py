from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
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


@app.get("/")
def root():
    return {
        "message": "AI HealthMate Backend is running"
    }
