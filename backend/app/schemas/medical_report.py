from pydantic import BaseModel
from typing import Optional, List


class MedicalTestResult(BaseModel):
    test_name: str
    value: str
    unit: Optional[str] = None
    reference_range: Optional[str] = None
    status: str = "unknown"


class MedicalReportResponse(BaseModel):
    filename: str
    file_type: str
    extracted_text: str
    tests: List[MedicalTestResult]
    summary: str
    disclaimer: str