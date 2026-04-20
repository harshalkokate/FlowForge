from fastapi import APIRouter, HTTPException, Request

from app.llm.client import get_client
from app.models.pipeline import PreviewTransformRequest, PreviewTransformResponse
from app.rate_limit import limiter

router = APIRouter(tags=["preview"])


@router.post("/preview-transform", response_model=PreviewTransformResponse)
@limiter.limit("5/minute")
async def preview_transform(
    request: Request, req: PreviewTransformRequest
) -> PreviewTransformResponse:
    if not req.instruction.strip():
        raise HTTPException(status_code=422, detail="instruction is required")
    if not req.input_column.strip():
        raise HTTPException(status_code=422, detail="input_column is required")
    if not req.output_columns:
        raise HTTPException(status_code=422, detail="at least one output_column is required")

    try:
        result = get_client().generate_transform_function(
            instruction=req.instruction,
            input_column=req.input_column,
            output_columns=req.output_columns,
            sample_rows=req.sample_rows,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return PreviewTransformResponse(
        code=result.code,
        attempts=result.attempts,
        input_tokens=result.input_tokens,
        output_tokens=result.output_tokens,
    )
