"""Local API adapter for Member 3's existing report analyzer."""

import importlib.util
import re
import sys
import tempfile
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool


MEMBER3_DIR = Path(__file__).resolve().parent
if str(MEMBER3_DIR) not in sys.path:
    sys.path.insert(0, str(MEMBER3_DIR))

SUPPORTED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp"}
SUPPORTED_LANGUAGES = {"English", "Hindi", "Hinglish"}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024


def _extract_units(text, parameters):
    """Return only unit tokens explicitly printed beside extracted values."""
    from report_analyzer.report_extractor import PARAMETER_ALIASES, normalize_text

    normalized = normalize_text(text)
    unit_pattern = (
        r"(10\^?3\s*/\s*[µμu]L|(?:million|lakh)\s*/\s*[µμu]L|"
        r"cells?\s*/\s*[µμu]L|/?[µμu]L|"
        r"(?:m?g|µg|μg)\s*/\s*dL|(?:m?g|µg|μg)\s*/\s*L|"
        r"(?:m?mol|µmol|μmol)\s*/\s*L|m?IU\s*/\s*L|"
        r"IU\s*/\s*mL|U\s*/\s*L|ng\s*/\s*mL|pg\s*/\s*mL|"
        r"ng\s*/\s*dL|pg|fL|%|°?C|bpm|mmHg|mEq\s*/\s*L)"
    )
    units = {}
    for parameter in parameters:
        for alias in PARAMETER_ALIASES.get(parameter, [parameter]):
            pattern = (
                r"\b" + re.escape(alias) + r"\b[\s:=-]*"
                r"[\d,]+(?:\.\d+)?[ \t]*"
                + unit_pattern
            )
            match = re.search(pattern, normalized, re.IGNORECASE)
            if match:
                units[parameter] = match.group(1)
                break
        else:
            units[parameter] = ""
    return units

app = FastAPI(title="AI HealthMate Report Analyzer API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class TextReportRequest(BaseModel):
    text: str
    language: str = "English"


def _check_language(language):
    if language not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=422,
            detail="Language must be English, Hindi, or Hinglish.",
        )


def _analyze_text(text, language):
    _check_language(language)
    if not text or not text.strip():
        raise HTTPException(status_code=422, detail="Report text is empty.")

    from report_analyzer.report_analysis import analyze_report
    from report_analyzer.report_extractor import extract_parameters
    from report_analyzer.parameter_explainer import get_parameter_explanation

    parameters = extract_parameters(text)
    results = analyze_report(text, parameters)
    explanations = {
        parameter: get_parameter_explanation(parameter, language)
        for parameter in parameters
    }
    return {
        "parameters": parameters,
        "results": results,
        "explanations": explanations,
        "units": _extract_units(text, parameters),
    }


def _analyze_file(path, language):
    _check_language(language)
    try:
        from report_analyzer.report_analyzer import analyze_file

        report = analyze_file(str(path), language=language)
    except ModuleNotFoundError as error:
        dependency = error.name or "a required package"
        raise HTTPException(
            status_code=503,
            detail=f"Report analysis dependency '{dependency}' is missing. Install Member 3/report_analyzer/requirements.txt into the project venv.",
        ) from error
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=422,
            detail="Unable to process this report. Confirm the file is valid and try a clearer or text-based report.",
        ) from error

    if not report.get("text", "").strip():
        if path.suffix.lower() == ".pdf":
            detail = (
                "No selectable text was found in this PDF. The existing PDF "
                "pipeline does not OCR scanned PDFs; upload a page as a PNG, "
                "JPG, or WEBP image for OCR."
            )
        else:
            detail = "OCR did not find readable text in this image. Try a clearer image."
        raise HTTPException(status_code=422, detail=detail)
    return report


@app.get("/api/report/health")
def report_health():
    cache_dir = Path.home() / ".EasyOCR" / "model"
    cached_models = {"craft_mlt_25k.pth", "english_g2.pth"}.issubset(
        {path.name for path in cache_dir.glob("*.pth")} if cache_dir.exists() else set()
    )
    dependencies = {
        "pymupdf": importlib.util.find_spec("pymupdf") is not None,
        "easyocr": importlib.util.find_spec("easyocr") is not None,
        "torch": importlib.util.find_spec("torch") is not None,
    }
    return {
        "status": "ok",
        "dependencies": dependencies,
        "easyocr_models_cached": cached_models,
        "pdf_text_ready": dependencies["pymupdf"],
        "image_ocr_ready": dependencies["easyocr"] and dependencies["torch"] and cached_models,
    }


@app.post("/api/report/analyze")
async def analyze_uploaded_report(
    file: UploadFile = File(...),
    language: str = Form("English"),
):
    filename = file.filename or ""
    extension = Path(filename).suffix.lower()
    if extension not in SUPPORTED_EXTENSIONS:
        raise HTTPException(
            status_code=415,
            detail="Supported report formats are PDF, PNG, JPG, JPEG, and WEBP.",
        )

    content = await file.read(MAX_UPLOAD_BYTES + 1)
    if not content:
        raise HTTPException(status_code=422, detail="The uploaded report is empty.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Maximum file size is 10 MB.")

    with tempfile.TemporaryDirectory(prefix="healthmate-report-") as temp_dir:
        path = Path(temp_dir) / f"report{extension}"
        path.write_bytes(content)
        report = await run_in_threadpool(_analyze_file, path, language)
        # Keep extracted PDF/OCR text inside the service; the UI receives structured data only.
        report["units"] = _extract_units(report.get("text", ""), report.get("parameters", {}))
        report.pop("text", None)
        return report


@app.post("/api/report/analyze-text")
def analyze_report_text(request: TextReportRequest):
    return _analyze_text(request.text, request.language)
