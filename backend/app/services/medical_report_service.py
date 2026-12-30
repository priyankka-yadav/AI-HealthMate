import io
import os
import re
import shutil
from pathlib import Path

import fitz
import pytesseract
from PIL import Image

# Tesseract is installed by the deployment image and found through PATH. Hosts
# with a nonstandard install location can set TESSERACT_CMD explicitly.
_tesseract_cmd = os.getenv("TESSERACT_CMD") or shutil.which("tesseract")
if _tesseract_cmd:
    pytesseract.pytesseract.tesseract_cmd = _tesseract_cmd


def extract_text_from_pdf(file_bytes: bytes) -> str:
    text_parts = []

    pdf = fitz.open(
        stream=file_bytes,
        filetype="pdf"
    )

    try:
        for page in pdf:
            page_text = page.get_text()

            if page_text.strip():
                text_parts.append(page_text)
            else:
                # OCR scanned PDF page
                pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))

                image = Image.open(
                    io.BytesIO(pix.tobytes("png"))
                )

                ocr_text = pytesseract.image_to_string(
                    image
                )

                if ocr_text.strip():
                    text_parts.append(ocr_text)
    finally:
        pdf.close()

    return "\n".join(text_parts).strip()


def extract_text_from_image(file_bytes: bytes) -> str:
    image = Image.open(
        io.BytesIO(file_bytes)
    )

    return pytesseract.image_to_string(
        image
    ).strip()


def extract_report_text(
    filename: str,
    file_bytes: bytes
) -> str:

    extension = Path(filename).suffix.lower()

    if extension == ".pdf":
        return extract_text_from_pdf(file_bytes)

    if extension in [".jpg", ".jpeg", ".png"]:
        return extract_text_from_image(file_bytes)

    raise ValueError(
        "Unsupported file type. Use PDF, JPG, JPEG, or PNG."
    )


def extract_test_results(text: str):
    results = []

    lines = [
        line.strip()
        for line in text.splitlines()
        if line.strip()
    ]

    # Basic pattern for common laboratory-report lines.
    #
    # Examples it can potentially recognize:
    # Hemoglobin 13.5 g/dL 12-16
    # Glucose 95 mg/dL 70-100

    pattern = re.compile(
        r"^(.+?)\s+"
        r"(\d+(?:\.\d+)?)\s*"
        r"([a-zA-Z/%µμ]+)?\s+"
        r"(\d+(?:\.\d+)?\s*[-–]\s*\d+(?:\.\d+)?)$"
    )

    for line in lines:
        match = pattern.match(line)

        if not match:
            continue

        test_name = match.group(1).strip()
        value = match.group(2).strip()
        unit = match.group(3)
        reference_range = match.group(4).strip()

        status = determine_status(
            value,
            reference_range
        )

        results.append({
            "test_name": test_name,
            "value": value,
            "unit": unit,
            "reference_range": reference_range,
            "status": status
        })

    return results


def determine_status(
    value: str,
    reference_range: str
) -> str:

    try:
        numeric_value = float(value)

        numbers = re.findall(
            r"\d+(?:\.\d+)?",
            reference_range
        )

        if len(numbers) < 2:
            return "unknown"

        lower = float(numbers[0])
        upper = float(numbers[1])

        if numeric_value < lower:
            return "low"

        if numeric_value > upper:
            return "high"

        return "normal"

    except (ValueError, TypeError):
        return "unknown"


def generate_summary(results) -> str:

    if not results:
        return (
            "No laboratory values could be reliably extracted "
            "from this report."
        )

    abnormal = [
        result
        for result in results
        if result["status"] in ["high", "low"]
    ]

    if not abnormal:
        return (
            "The analyzer did not identify laboratory values "
            "outside the reference ranges that were successfully "
            "extracted from the report."
        )

    names = [
        result["test_name"]
        for result in abnormal
    ]

    return (
        "Some extracted laboratory values are outside the "
        "reference ranges shown in the report: "
        + ", ".join(names)
        + ". These findings are not a diagnosis and should "
          "be interpreted by a qualified healthcare professional."
    )
