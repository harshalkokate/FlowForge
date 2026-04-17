from __future__ import annotations

import json
from pathlib import Path

import pytest

from app.models.pipeline import PipelineGraph

FIXTURES = Path(__file__).parent / "fixtures"


def _load(name: str) -> PipelineGraph:
    return PipelineGraph.model_validate_json((FIXTURES / name).read_text())


@pytest.fixture
def simple_graph() -> PipelineGraph:
    return _load("simple_pipeline.json")


@pytest.fixture
def complex_graph() -> PipelineGraph:
    return _load("complex_pipeline.json")


@pytest.fixture
def invalid_graph() -> PipelineGraph:
    return _load("invalid_pipeline.json")
