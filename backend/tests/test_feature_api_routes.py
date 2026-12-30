import os
from io import BytesIO
from pathlib import Path
import sys

import fitz
import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw, ImageFont


PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT))

# Keep route tests isolated from any local or hosted database configuration.
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET_KEY"] = "route-test-secret-key-with-more-than-32-bytes"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_disease_health_and_symptoms_routes(client):
    health = client.get("/api/disease/health")
    symptoms = client.get("/api/disease/symptoms")

    assert health.status_code == 200
    assert health.json() == {"status": "ok", "model_loaded": True}
    assert symptoms.status_code == 200
    assert "fever" in symptoms.json()["symptoms"]


def test_disease_prediction_route_uses_loaded_model(client):
    response = client.post("/api/disease/predict", json={"symptoms": ["fever"]})

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "success"
    assert payload["top_predictions"]
    assert payload["top_predictions"][0]["model_confidence"] >= 0


def test_report_text_route_returns_existing_analyzer_shape(client):
    response = client.post(
        "/api/report/analyze-text",
        json={
            "text": "Hemoglobin: 10.2 g/dL\nReference Range: 12-16 g/dL",
            "language": "English",
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["parameters"]["Hemoglobin"] == 10.2
    assert "Hemoglobin" in payload["results"]
    assert payload["explanations"]["Hemoglobin"]


def test_report_upload_route_analyzes_pdf(client):
    document = fitz.open()
    page = document.new_page()
    page.insert_text((72, 72), "Hemoglobin: 10.2 g/dL\nReference Range: 12-16 g/dL")
    pdf_bytes = document.tobytes()
    document.close()

    response = client.post(
        "/api/report/analyze",
        data={"language": "English"},
        files={"file": ("report.pdf", BytesIO(pdf_bytes), "application/pdf")},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["parameters"]["Hemoglobin"] == 10.2
    assert "Hemoglobin" in payload["results"]
    assert payload["explanations"]["Hemoglobin"]


def test_report_upload_route_accepts_image_with_existing_analyzer(monkeypatch, client):
    from app.routers import report_analyzer_api

    def fake_analyze_file(file_path, language):
        assert Path(file_path).suffix == ".png"
        assert Path(file_path).is_file()
        assert language == "Hindi"
        return {"text": "Hemoglobin 12", "parameters": {}, "results": {}, "explanations": {}}

    monkeypatch.setattr(report_analyzer_api, "analyze_file", fake_analyze_file)
    response = client.post(
        "/api/report/analyze",
        data={"language": "Hindi"},
        files={"file": ("report.png", b"existing image bytes", "image/png")},
    )

    assert response.status_code == 200
    assert response.json()["text"] == "Hemoglobin 12"


def test_report_image_upload_runs_easyocr(client):
    image = Image.new("RGB", (1500, 300), "white")
    draw = ImageDraw.Draw(image)
    font = ImageFont.load_default(size=56)
    draw.text((40, 40), "Hemoglobin 10.2 g/dL", fill="black", font=font)
    draw.text((40, 150), "Reference Range 12-16 g/dL", fill="black", font=font)
    image_bytes = BytesIO()
    image.save(image_bytes, format="PNG")

    response = client.post(
        "/api/report/analyze",
        data={"language": "English"},
        files={"file": ("synthetic-report.png", image_bytes.getvalue(), "image/png")},
    )

    assert response.status_code == 200, response.text
    payload = response.json()
    assert "Hemoglobin" in payload["text"]
    assert "Hemoglobin" in payload["parameters"]


def test_report_routes_validate_language_and_empty_text(client):
    bad_language = client.post(
        "/api/report/analyze-text",
        json={"text": "Hemoglobin: 10.2", "language": "French"},
    )
    empty_text = client.post(
        "/api/report/analyze-text",
        json={"text": "  ", "language": "English"},
    )

    assert bad_language.status_code == 422
    assert empty_text.status_code == 422


def test_medicine_health_and_search_routes(client):
    health = client.get("/api/medicine/health")
    response = client.get("/api/medicine/search", params={"q": " pArA "})

    assert health.status_code == 200
    assert health.json()["medicine_count"] == 510
    assert response.status_code == 200
    payload = response.json()
    assert payload["query"] == "pArA"
    assert payload["count"] >= len(payload["results"])
    assert payload["results"][0]["name"] == "Paracetamol"


def test_medicine_search_preserves_empty_and_max_length_errors(client):
    empty = client.get("/api/medicine/search", params={"q": "   "})
    too_long = client.get("/api/medicine/search", params={"q": "x" * 101})

    assert empty.status_code == 422
    assert empty.json()["detail"] == "Enter a medicine name to search."
    assert too_long.status_code == 422
    assert too_long.json()["detail"] == "Medicine search must be 100 characters or fewer."


def test_existing_backend_feature_routes_are_still_registered():
    registered = {
        (path, method.upper())
        for path, operations in app.openapi()["paths"].items()
        for method in operations
    }
    expected = {
        ("/api/auth/signup", "POST"),
        ("/api/auth/login", "POST"),
        ("/api/patient/profile", "GET"),
        ("/api/dashboard", "GET"),
        ("/api/reports/analyze", "POST"),
        ("/api/medicines/search", "GET"),
        ("/api/hospitals/search", "POST"),
        ("/api/blood-bank/banks", "GET"),
        ("/api/vault/documents", "GET"),
        ("/api/prediction/predict", "POST"),
        ("/api/medical-assistant/medicines", "GET"),
    }
    assert expected <= registered
