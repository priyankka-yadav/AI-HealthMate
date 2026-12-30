FROM node:24-slim AS frontend-build

# Keep the repository layout so the frontend's existing cross-member imports
# resolve exactly as they do from the project root.
WORKDIR /workspace
COPY ["Member 1/frontend/package.json", "Member 1/frontend/package-lock.json", "Member 1/frontend/"]
RUN cd "Member 1/frontend" && npm ci
COPY ["Member 1/frontend/", "Member 1/frontend/"]
COPY ["Member 4/blood-bank/", "Member 4/blood-bank/"]
COPY ["Member 4/hospital-finder/", "Member 4/hospital-finder/"]
RUN cd "Member 1/frontend" && npm run build

FROM python:3.12-slim AS backend-runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    EASYOCR_MODEL_DIR=/opt/easyocr

RUN apt-get update \
    && apt-get install -y --no-install-recommends tesseract-ocr libgl1 libglib2.0-0 libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace
COPY backend/requirements.txt /workspace/backend/requirements.txt
COPY backend/docker-constraints-cpu.txt /workspace/backend/docker-constraints-cpu.txt
# EasyOCR requires torch and torchvision. Pin the matching CPU-only PyTorch
# wheels for this CPU runtime so pip doesn't fetch the CUDA-enabled PyPI builds.
RUN python -m pip install --no-cache-dir \
    --index-url https://download.pytorch.org/whl/cpu \
    torch==2.16.0+cpu torchvision==0.29.2+cpu
RUN python -m pip install --no-cache-dir \
    --extra-index-url https://download.pytorch.org/whl/cpu \
    --constraint /workspace/backend/docker-constraints-cpu.txt \
    -r /workspace/backend/requirements.txt

# Keep the monorepo paths expected by the integrated feature routers.
COPY backend/app /workspace/backend/app
COPY backend/migrations /workspace/backend/migrations
COPY backend/data /workspace/backend/data
COPY backend/import_blood_banks.py /workspace/backend/import_blood_banks.py
COPY ["Member 3/disease2/src", "/workspace/Member 3/disease2/src"]
COPY ["Member 3/disease2/models", "/workspace/Member 3/disease2/models"]
COPY ["Member 3/disease2/data/common_diseases/common_disease_rules.json", "/workspace/Member 3/disease2/data/common_diseases/common_disease_rules.json"]
COPY ["Member 3/disease2/symptom_list.txt", "/workspace/Member 3/disease2/symptom_list.txt"]
COPY ["Member 3/src/specialist_mapping.py", "/workspace/Member 3/src/specialist_mapping.py"]
COPY ["Member 3/report_analyzer", "/workspace/Member 3/report_analyzer"]
COPY ["Member 4/medicine-assistant/src/data/medicines.json", "/workspace/Member 4/medicine-assistant/src/data/medicines.json"]
COPY --from=frontend-build ["/workspace/Member 1/frontend/dist", "/workspace/Member 1/frontend/dist"]

# Download and cache English EasyOCR weights into the image so first-use OCR
# does not depend on runtime access to model-download hosts.
RUN python -c "import easyocr; easyocr.Reader(['en'], gpu=False, model_storage_directory='/opt/easyocr')"

WORKDIR /workspace/backend
EXPOSE 8003
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8003}"]
