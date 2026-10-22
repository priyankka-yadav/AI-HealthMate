from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile
)
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.auth import get_current_user
from app.schemas.medical_report import (
    MedicalReportResponse
)
from app.services.medical_report_service import (
    extract_report_text,
    extract_test_results,
    generate_summary
)


router = APIRouter(
    prefix="/api/reports",
    tags=["Medical Report Analyzer"]
)


ALLOWED_EXTENSIONS = {
    ".pdf",
    ".jpg",
    ".jpeg",
    ".png"
}

MAX_FILE_SIZE = 10 * 1024 * 1024


@router.post(
    "/analyze",
    response_model=MedicalReportResponse
)
async def analyze_medical_report(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    filename = file.filename or ""

    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=(
                "Unsupported file type. "
                "Upload PDF, JPG, JPEG, or PNG."
            )
        )

    file_bytes = await file.read()

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File size must not exceed 10 MB."
        )

    try:
        extracted_text = extract_report_text(
            filename,
            file_bytes
        )
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Could not process the report: {str(exc)}"
        )

    if not extracted_text:
        raise HTTPException(
            status_code=422,
            detail=(
                "Could not extract readable text from "
                "the uploaded report."
            )
        )

    tests = extract_test_results(
        extracted_text
    )

    summary = generate_summary(
        tests
    )

    return {
        "filename": filename,
        "file_type": extension.replace(".", ""),
        "extracted_text": extracted_text,
        "tests": tests,
        "summary": summary,
        "disclaimer": (
            "This report analyzer extracts information from "
            "uploaded medical documents. It does not provide "
            "a medical diagnosis. Reference ranges may vary "
            "between laboratories. Consult a qualified "
            "healthcare professional for interpretation."
        )
    }