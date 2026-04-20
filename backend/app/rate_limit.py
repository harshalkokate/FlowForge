"""Shared slowapi limiter.

LLM-backed endpoints are unauthenticated and expensive; we cap per-IP request
rate here so a loop on a single box can't drain the Anthropic budget. Tests
can clear/disable the limiter by setting `FLOWFORGE_DISABLE_RATE_LIMIT=1`.
"""

from __future__ import annotations

import os

from slowapi import Limiter
from slowapi.util import get_remote_address


def _key_func(request) -> str:  # type: ignore[no-untyped-def]
    return get_remote_address(request)


limiter = Limiter(
    key_func=_key_func,
    enabled=os.getenv("FLOWFORGE_DISABLE_RATE_LIMIT") != "1",
)
