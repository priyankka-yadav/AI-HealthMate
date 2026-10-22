from datetime import datetime

from pydantic import BaseModel


class MedicalDocumentResponse(BaseModel):
    id: int
    name: str
    category: str
    file_type: str
    content_type: str
    size_bytes: int
    created_at: datetime

    class Config:
        from_attributes = True
