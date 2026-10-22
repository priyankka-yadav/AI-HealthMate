
from pydantic import BaseModel
from typing import List, Optional, Any


class PredictionRequest(BaseModel):
    symptoms: List[str]


class PredictionResponse(BaseModel):
    status: str
    message: str
    predictions: List[dict] = []
    recognized_symptoms: Optional[List[str]] = None
    unrecognized_symptoms: Optional[List[str]] = None
    disclaimer: Optional[str] = None
