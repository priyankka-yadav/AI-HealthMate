import asyncio
import sys
import tempfile
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel


PROJECT_ROOT = Path(__file__).resolve().parents[3]
MEMBER3_ROOT = PROJECT_ROOT / "Member 3"
if str(MEMBER3_ROOT) not in sys.path:
    sys.path.insert(0, str(MEMBER3_ROOT))

from report_analyzer.report_analyzer import analyze_file  # noqa: E402
from report_analyzer.report_extractor import extract_parameters  # noqa: E402
from report_analyzer.report_analysis import analyze_report  # noqa: E402
from report_analyzer.parameter_explainer import (  # noqa: E402
    get_parameter_explanation,
)


router = APIRouter(prefix="/api/report", tags=["Report Analyzer"])
MAX_FILE_SIZE = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp"}
SUPPORTED_LANGUAGES = {"English", "Hindi", "Hinglish"}


class ReportTextRequest(BaseModel):
    text: str
    language: str = "English"


def _validate_language(language: str) -> None:
    if language not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=422,
            detail="Language must be English, Hindi, or Hinglish.",
        )


def _analyze_text(text: str, language: str) -> dict:
    if not text.strip():
        raise HTTPException(status_code=422, detail="Report text is empty.")
    _validate_language(language)
    parameters = extract_parameters(text)
    results = analyze_report(text, parameters)
    explanations = {
        name: get_parameter_explanation(name, language)
        for name in parameters
    }
    return {
        "text": text,
        "parameters": parameters,
        "results": results,
        "explanations": explanations,
    }


@router.post("/analyze-text")
def analyze_report_text(request: ReportTextRequest):
    return _analyze_text(request.text, request.language)


@router.post("/analyze")
async def analyze_report_upload(
    file: UploadFile = File(...),
    language: str = Form("English"),
):
    _validate_language(language)
    filename = Path(file.filename or "").name
    extension = Path(filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Supported report formats are PDF, PNG, JPG, JPEG, and WEBP.",
        )

    contents = await file.read(MAX_FILE_SIZE + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="The uploaded report is empty.")
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="Maximum file size is 10 MB.")

    try:
        with tempfile.TemporaryDirectory(prefix="healthmate-report-") as temp_dir:
            temp_path = Path(temp_dir) / f"report{extension}"
            temp_path.write_bytes(contents)
            analysis = await asyncio.to_thread(analyze_file, str(temp_path), language)
    except ModuleNotFoundError as exc:
        if exc.name in {"easyocr", "torch"}:
            raise HTTPException(
                status_code=503,
                detail=(
                    "A report analysis dependency is missing. Install "
                    "Member 3/report_analyzer/requirements.txt."
                ),
            ) from exc
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Unable to process this report. Confirm the file is valid and try a clearer or text-based report.",
        ) from exc

    if not analysis.get("text", "").strip():
        if extension == ".pdf":
            raise HTTPException(
                status_code=422,
                detail="No selectable text was found in this PDF. The existing PDF pipeline does not OCR scanned PDFs; upload a page as an image for OCR.",
            )
        raise HTTPException(
            status_code=422,
            detail="OCR did not find readable text in this image. Try a clearer image.",
        )
    return analysis
