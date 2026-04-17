from __future__ import annotations

from app.codegen.graph_validator import validate_graph
from app.models.pipeline import (
    FlowEdge,
    FlowNode,
    PipelineGraph,
    PipelineMetadata,
    PortDefinition,
)


def test_valid_graph(simple_graph) -> None:
    r = validate_graph(simple_graph)
    assert r.ok
    assert r.errors == []


def test_cycle_detected(invalid_graph) -> None:
    r = validate_graph(invalid_graph)
    assert not r.ok
    assert any("cycle" in e.lower() for e in r.errors)


def test_missing_required_input() -> None:
    node = FlowNode(
        id="py1",
        type="transform.python",
        label="py",
        position={"x": 0, "y": 0},
        config={"function_body": "def transform(df):\n    return df"},
        inputs=[PortDefinition(id="in", name="input", dataType="dataframe", required=True)],
        outputs=[PortDefinition(id="out", name="output", dataType="dataframe", required=False)],
    )
    graph = PipelineGraph(
        id="g",
        name="g",
        target="airflow",
        nodes=[node],
        edges=[],
        metadata=PipelineMetadata(created="2026-04-17T00:00:00Z"),
    )
    r = validate_graph(graph)
    assert not r.ok
    assert any("required input" in e for e in r.errors)


def test_edge_to_missing_node() -> None:
    node = FlowNode(
        id="py1",
        type="transform.python",
        label="py",
        position={"x": 0, "y": 0},
        config={},
        inputs=[PortDefinition(id="in", name="input", dataType="dataframe", required=False)],
        outputs=[],
    )
    graph = PipelineGraph(
        id="g",
        name="g",
        target="airflow",
        nodes=[node],
        edges=[FlowEdge(id="e1", source="ghost", sourceHandle="out", target="py1", targetHandle="in")],
        metadata=PipelineMetadata(created="2026-04-17T00:00:00Z"),
    )
    r = validate_graph(graph)
    assert any("missing source node" in e for e in r.errors)


def test_orphan_emits_warning() -> None:
    a = FlowNode(
        id="a",
        type="transform.python",
        label="a",
        position={"x": 0, "y": 0},
        config={},
        inputs=[],
        outputs=[PortDefinition(id="out", name="output", dataType="dataframe", required=False)],
    )
    b = FlowNode(
        id="b",
        type="transform.python",
        label="b",
        position={"x": 0, "y": 0},
        config={},
        inputs=[],
        outputs=[PortDefinition(id="out", name="output", dataType="dataframe", required=False)],
    )
    graph = PipelineGraph(
        id="g",
        name="g",
        target="airflow",
        nodes=[a, b],
        edges=[],
        metadata=PipelineMetadata(created="2026-04-17T00:00:00Z"),
    )
    r = validate_graph(graph)
    assert r.ok
    assert len(r.warnings) == 2
