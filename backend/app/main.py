import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.rate_limit import limiter
from app.routers import compile as compile_router
from app.routers import preview as preview_router
from app.routers import templates as templates_router
from app.routers import validate as validate_router

load_dotenv()

app = FastAPI(title="FlowForge API", version="0.1.0")

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

app.include_router(compile_router.router)
app.include_router(validate_router.router)
app.include_router(templates_router.router)
app.include_router(preview_router.router)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
