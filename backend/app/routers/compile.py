from fastapi import APIRouter

from app.models.pipeline import CompileRequest, CompileResponse, CompileStats

router = APIRouter(tags=["compile"])


@router.post("/compile", response_model=CompileResponse)
async def compile_pipeline(req: CompileRequest) -> CompileResponse:
    return CompileResponse(
        code="",
        filename="",
        target=req.graph.target,
        warnings=[],
        stats=CompileStats(nodes_compiled=len(req.graph.nodes)),
    )
