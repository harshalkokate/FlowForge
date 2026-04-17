from fastapi import APIRouter

from app.codegen.graph_validator import validate_graph
from app.models.pipeline import PipelineGraph, ValidateResponse

router = APIRouter(tags=["validate"])


@router.post("/validate", response_model=ValidateResponse)
async def validate_pipeline(graph: PipelineGraph) -> ValidateResponse:
    r = validate_graph(graph)
    return ValidateResponse(valid=r.ok, errors=r.errors, warnings=r.warnings)
