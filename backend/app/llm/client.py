"""Anthropic client wrapper.

Generates a Python transform function for `transform.llm` nodes at compile
time. Uses Jinja2 templates in prompts/ — prompts never live inline per the
CLAUDE.md hard rule. Self-heals syntax errors by re-prompting up to 3 times
with `fix_code.txt`.
"""

from __future__ import annotations

import ast
import logging
import os
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from jinja2 import Environment, FileSystemLoader, select_autoescape

logger = logging.getLogger(__name__)

PROMPTS_DIR = Path(__file__).parent / "prompts"
DEFAULT_MODEL = os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-20250514")
MAX_ATTEMPTS = 3
MAX_TOKENS = 1024

_FENCE_RE = re.compile(r"^\s*```(?:python)?\s*\n(.*?)\n```\s*$", re.DOTALL)


@dataclass
class TransformResult:
    code: str
    attempts: int
    input_tokens: int
    output_tokens: int


class AnthropicClient:
    def __init__(self, api_key: str | None = None, model: str | None = None):
        self._api_key = api_key or os.getenv("ANTHROPIC_API_KEY")
        self._model = model or DEFAULT_MODEL
        self._env = Environment(
            loader=FileSystemLoader(PROMPTS_DIR),
            autoescape=select_autoescape(enabled_extensions=()),
            keep_trailing_newline=True,
        )
        self._client: Any | None = None

    def _get_client(self) -> Any:
        if self._client is not None:
            return self._client
        if not self._api_key:
            raise RuntimeError(
                "ANTHROPIC_API_KEY not set — cannot call Claude for LLM transform node"
            )
        from anthropic import Anthropic

        self._client = Anthropic(api_key=self._api_key)
        return self._client

    def _render(self, template: str, **ctx: Any) -> str:
        return self._env.get_template(template).render(**ctx)

    def _call(self, prompt: str) -> tuple[str, int, int]:
        client = self._get_client()
        resp = client.messages.create(
            model=self._model,
            max_tokens=MAX_TOKENS,
            messages=[{"role": "user", "content": prompt}],
        )
        text = "".join(
            block.text for block in resp.content if getattr(block, "type", None) == "text"
        ).strip()
        input_tokens = getattr(resp.usage, "input_tokens", 0)
        output_tokens = getattr(resp.usage, "output_tokens", 0)
        logger.info(
            "anthropic call tokens in=%d out=%d model=%s",
            input_tokens,
            output_tokens,
            self._model,
        )
        return text, input_tokens, output_tokens

    def generate_transform_function(
        self,
        instruction: str,
        input_column: str,
        output_columns: list[str],
        sample_rows: list[dict] | None = None,
    ) -> TransformResult:
        prompt = self._render(
            "transform_column.txt",
            instruction=instruction,
            input_column=input_column,
            output_columns=output_columns,
            sample_rows=sample_rows or [],
        )
        total_in = 0
        total_out = 0
        last_error: Exception | None = None
        code = ""
        for attempt in range(1, MAX_ATTEMPTS + 1):
            text, t_in, t_out = self._call(prompt)
            total_in += t_in
            total_out += t_out
            code = _strip_fence(text)
            try:
                tree = ast.parse(code)
                _assert_defines_transform_row(tree)
                _assert_no_forbidden(tree)
                return TransformResult(
                    code=code,
                    attempts=attempt,
                    input_tokens=total_in,
                    output_tokens=total_out,
                )
            except (SyntaxError, ValueError) as exc:
                last_error = exc
                logger.warning(
                    "generated code invalid on attempt %d: %s", attempt, exc
                )
                prompt = self._render(
                    "fix_code.txt",
                    error=str(exc),
                    code=code,
                    instruction=instruction,
                )
        raise RuntimeError(
            f"LLM failed to produce valid Python after {MAX_ATTEMPTS} attempts: {last_error}"
        )


def _strip_fence(text: str) -> str:
    m = _FENCE_RE.match(text.strip())
    if m:
        return m.group(1).strip()
    return text.strip()


FORBIDDEN_CALLS: frozenset[str] = frozenset(
    {
        "open",
        "exec",
        "eval",
        "compile",
        "__import__",
        "getattr",
        "setattr",
        "globals",
        "locals",
        "vars",
        "input",
        "help",
        "breakpoint",
    }
)


def _assert_defines_transform_row(tree: ast.AST) -> None:
    for node in getattr(tree, "body", []):
        if isinstance(node, ast.FunctionDef) and node.name == "transform_row":
            return
    raise ValueError("Generated code must define a top-level `transform_row` function")


def _assert_no_forbidden(tree: ast.AST) -> None:
    """AST-walk rejecting imports and dangerous builtins.

    LLMs can be steered by prompt injection to emit code that passes
    `ast.parse` but exfiltrates data via `import requests` + `.post(...)`.
    The prompt tells them not to; this enforces it.
    """
    for node in ast.walk(tree):
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            raise ValueError(
                "Generated code must not use `import` or `from ... import`"
            )
        if isinstance(node, ast.Call):
            fn = node.func
            if isinstance(fn, ast.Name) and fn.id in FORBIDDEN_CALLS:
                raise ValueError(
                    f"Generated code must not call {fn.id!r}"
                )
            if isinstance(fn, ast.Attribute):
                attr = fn.attr
                if attr in {"system", "popen", "spawn", "run", "Popen"}:
                    raise ValueError(
                        f"Generated code must not call subprocess/os method {attr!r}"
                    )
        if isinstance(node, ast.Attribute) and isinstance(node.value, ast.Name):
            if node.value.id == "__builtins__":
                raise ValueError("Generated code must not touch `__builtins__`")


_default: AnthropicClient | None = None


def get_client() -> AnthropicClient:
    global _default
    if _default is None:
        _default = AnthropicClient()
    return _default
