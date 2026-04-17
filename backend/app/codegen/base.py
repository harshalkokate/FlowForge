from __future__ import annotations

import re
from abc import ABC, abstractmethod

from app.models.pipeline import PipelineGraph


class BaseCodeGenerator(ABC):
    """Abstract base for per-target code generators."""

    target: str = ""

    @abstractmethod
    def generate(self, graph: PipelineGraph) -> str:
        raise NotImplementedError


_IDENT_RE = re.compile(r"[^A-Za-z0-9_]")


def sanitize_id(name: str) -> str:
    """Produce a Python-identifier-safe slug from any string."""
    if not name:
        return "_"
    cleaned = _IDENT_RE.sub("_", name).strip("_")
    if not cleaned:
        return "_"
    if cleaned[0].isdigit():
        cleaned = "_" + cleaned
    return cleaned


def indent(code: str, levels: int = 1, spaces_per_level: int = 4) -> str:
    """Indent every line in `code` by `levels * spaces_per_level` spaces."""
    pad = " " * (levels * spaces_per_level)
    return "\n".join((pad + line) if line else line for line in code.splitlines())
