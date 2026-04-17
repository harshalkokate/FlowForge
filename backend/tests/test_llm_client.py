"""Unit tests for AnthropicClient.

We mock the raw `messages.create` call so tests never hit the real API.
Covers the retry-on-syntax-error path and the fence-stripping helper.
"""

from __future__ import annotations

from types import SimpleNamespace

import pytest

from app.llm.client import AnthropicClient, _strip_fence


def _fake_response(text: str, in_tokens: int = 10, out_tokens: int = 20):
    return SimpleNamespace(
        content=[SimpleNamespace(type="text", text=text)],
        usage=SimpleNamespace(input_tokens=in_tokens, output_tokens=out_tokens),
    )


class _FakeMessages:
    def __init__(self, texts: list[str]):
        self._texts = list(texts)
        self.calls = 0

    def create(self, **kwargs):
        self.calls += 1
        text = self._texts.pop(0)
        return _fake_response(text)


def _install_fake_client(client: AnthropicClient, texts: list[str]) -> _FakeMessages:
    fake_messages = _FakeMessages(texts)
    client._client = SimpleNamespace(messages=fake_messages)  # skip get_client()
    return fake_messages


def test_happy_path_returns_code():
    client = AnthropicClient(api_key="test")
    _install_fake_client(
        client,
        [
            "def transform_row(value: str) -> dict:\n    return {'email': None}",
        ],
    )
    result = client.generate_transform_function(
        instruction="Extract the email",
        input_column="raw",
        output_columns=["email"],
        sample_rows=[{"raw": "hi foo@bar.com"}],
    )
    assert "def transform_row" in result.code
    assert result.attempts == 1
    assert result.input_tokens == 10
    assert result.output_tokens == 20


def test_retries_on_syntax_error():
    client = AnthropicClient(api_key="test")
    fake = _install_fake_client(
        client,
        [
            "def transform_row(value:\n    return {}",  # bad syntax
            "def transform_row(value):\n    return {'email': None}",
        ],
    )
    result = client.generate_transform_function(
        instruction="x", input_column="raw", output_columns=["email"]
    )
    assert result.attempts == 2
    assert fake.calls == 2


def test_gives_up_after_max_attempts():
    client = AnthropicClient(api_key="test")
    _install_fake_client(client, ["nonsense ==="] * 3)
    with pytest.raises(RuntimeError):
        client.generate_transform_function(
            instruction="x", input_column="raw", output_columns=["email"]
        )


def test_requires_transform_row_definition():
    client = AnthropicClient(api_key="test")
    _install_fake_client(
        client,
        [
            "def other(x):\n    return x",
            "def other(x):\n    return x",
            "def other(x):\n    return x",
        ],
    )
    with pytest.raises(RuntimeError):
        client.generate_transform_function(
            instruction="x", input_column="raw", output_columns=["email"]
        )


def test_strip_fence_removes_markdown():
    assert _strip_fence("```python\ndef f():\n    pass\n```") == "def f():\n    pass"
    assert _strip_fence("```\ndef f():\n    pass\n```") == "def f():\n    pass"
    assert _strip_fence("def f():\n    pass") == "def f():\n    pass"
