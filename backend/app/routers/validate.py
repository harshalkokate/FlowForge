from fastapi import APIRouter

from app.models.pipeline import PipelineGraph, ValidateResponse

router = APIRouter(tags=["validate"])


@router.post("/validate", response_model=ValidateResponse)
async def validate_pipeline(graph: PipelineGraph) -> ValidateResponse:
    return ValidateResponse(valid=True, errors=[], warnings=[])
