import io
import uuid
import zipfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.medical_document import MedicalDocument
from app.models.user import User
from app.routers.auth import get_current_user
from app.schemas.medical_document import MedicalDocumentResponse
from app.services.vault_storage import get_stored_file, get_vault_directory


router = APIRouter(prefix="/api/vault/documents", tags=["Medical Vault"])
MAX_FILE_SIZE = 10 * 1024 * 1024
ALLOWED_TYPES = {
    ".pdf": ("application/pdf", lambda data: data.startswith(b"%PDF-")),
    ".jpg": ("image/jpeg", lambda data: data.startswith(b"\xff\xd8\xff")),
    ".jpeg": ("image/jpeg", lambda data: data.startswith(b"\xff\xd8\xff")),
    ".png": ("image/png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
    ".webp": ("image/webp", lambda data: len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"),
    ".doc": ("application/msword", lambda data: data.startswith(b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1")),
    ".docx": (
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        lambda data: _is_docx(data),
    ),
}
ALLOWED_CATEGORIES = {
    "Medical Document", "Lab Report", "Prescription", "Doctor Report",
    "Scan / Imaging", "Insurance Document",
}


def _is_docx(data: bytes) -> bool:
    if not data.startswith(b"PK\x03\x04"):
        return False
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            return "word/document.xml" in archive.namelist()
    except (OSError, zipfile.BadZipFile):
        return False


def _response(document: MedicalDocument) -> dict:
    return {
        "id": document.id,
        "name": document.original_name,
        "category": document.category,
        "file_type": document.file_type,
        "content_type": document.content_type,
        "size_bytes": document.size_bytes,
        "created_at": document.created_at,
    }


def _owned_document(document_id: int, user_id: int, db: Session) -> MedicalDocument:
    document = db.query(MedicalDocument).filter(
        MedicalDocument.id == document_id,
        MedicalDocument.user_id == user_id,
    ).first()
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.get("", response_model=list[MedicalDocumentResponse])
def list_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    documents = db.query(MedicalDocument).filter(
        MedicalDocument.user_id == current_user.id
    ).order_by(MedicalDocument.created_at.desc(), MedicalDocument.id.desc()).all()
    return [_response(document) for document in documents]


@router.post("", response_model=MedicalDocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    category: str = Form(..., max_length=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if category not in ALLOWED_CATEGORIES:
        raise HTTPException(status_code=422, detail="Unsupported document category")
    filename = Path(file.filename or "").name.strip()
    extension = Path(filename).suffix.lower()
    if not filename or len(filename) > 255 or extension not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Upload a PDF, JPG, JPEG, PNG, WEBP, DOC, or DOCX file.",
        )

    contents = await file.read(MAX_FILE_SIZE + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File size must not exceed 10 MB")
    content_type, signature_check = ALLOWED_TYPES[extension]
    if not signature_check(contents):
        raise HTTPException(status_code=400, detail="File content does not match its extension")

    storage_key = f"{uuid.uuid4().hex}{extension}"
    destination = get_stored_file(storage_key)
    try:
        destination.write_bytes(contents)
        try:
            destination.chmod(0o600)
        except OSError:
            pass
    except OSError as exc:
        raise HTTPException(status_code=500, detail="Unable to store the document") from exc

    document = MedicalDocument(
        user_id=current_user.id,
        original_name=filename,
        category=category,
        file_type=extension[1:].upper(),
        content_type=content_type,
        size_bytes=len(contents),
        storage_key=storage_key,
    )
    db.add(document)
    try:
        db.commit()
        db.refresh(document)
    except Exception:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise
    return _response(document)


@router.get("/{document_id}/download")
def download_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document = _owned_document(document_id, current_user.id, db)
    try:
        path = get_stored_file(document.storage_key)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Document not found") from exc
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Document file is missing")
    return FileResponse(
        path,
        media_type=document.content_type,
        filename=document.original_name,
        content_disposition_type="attachment",
    )


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document = _owned_document(document_id, current_user.id, db)
    try:
        stored_path = get_stored_file(document.storage_key)
    except ValueError:
        stored_path = None
    db.delete(document)
    db.commit()
    if stored_path is not None:
        stored_path.unlink(missing_ok=True)
