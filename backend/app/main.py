import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import compile as compile_router
from app.routers import preview as preview_router
from app.routers import templates as templates_router
from app.routers import validate as validate_router

load_dotenv()

app = FastAPI(title="FlowForge API", version="0.1.0")

origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(compile_router.router)
app.include_router(validate_router.router)
app.include_router(templates_router.router)
app.include_router(preview_router.router)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
