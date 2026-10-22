
from fastapi import APIRouter, HTTPException

from app.schemas.prediction import (
    PredictionRequest,
    PredictionResponse,
)

from app.ml.predict_disease import predict_disease


router = APIRouter(
    prefix="/api/prediction",
    tags=["Disease Prediction"],
)


@router.post(
    "/predict",
    response_model=PredictionResponse,
)
def predict(request: PredictionRequest):
    try:
        result = predict_disease(request.symptoms)

        if result.get("status") == "error":
            raise HTTPException(
                status_code=400,
                detail=result.get("message", "Prediction failed."),
            )

        return result

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )