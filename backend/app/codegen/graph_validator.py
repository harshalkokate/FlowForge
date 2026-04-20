from __future__ import annotations

import ast
import re
from dataclasses import dataclass, field
from typing import get_args

import networkx as nx

from app.models.pipeline import FlowNode, NodeType, PipelineGraph

VALID_NODE_TYPES = set(get_args(NodeType))

MAX_LLM_NODES_PER_GRAPH = 20
MAX_NODES_PER_GRAPH = 500

_IDENT_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$")


@dataclass
class ValidationResult:
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    @property
    def ok(self) -> bool:
        return not self.errors


def validate_graph(graph: PipelineGraph) -> ValidationResult:
    r = ValidationResult()

    if len(graph.nodes) > MAX_NODES_PER_GRAPH:
        r.errors.append(
            f"Graph has {len(graph.nodes)} nodes (max {MAX_NODES_PER_GRAPH})."
        )

    llm_count = sum(1 for n in graph.nodes if n.type == "transform.llm")
    if llm_count > MAX_LLM_NODES_PER_GRAPH:
        r.errors.append(
            f"Graph has {llm_count} transform.llm nodes (max {MAX_LLM_NODES_PER_GRAPH})."
        )

    node_by_id = {n.id: n for n in graph.nodes}
    if len(node_by_id) != len(graph.nodes):
        r.errors.append("Duplicate node ids detected.")

    for node in graph.nodes:
        if node.type not in VALID_NODE_TYPES:
            r.errors.append(f"Unknown node type: {node.type!r} on node {node.id!r}")
            continue
        for err in _validate_node_config(node):
            r.errors.append(err)

    input_ports_connected: dict[tuple[str, str], int] = {}
    for edge in graph.edges:
        if edge.source not in node_by_id:
            r.errors.append(f"Edge {edge.id!r} references missing source node {edge.source!r}")
            continue
        if edge.target not in node_by_id:
            r.errors.append(f"Edge {edge.id!r} references missing target node {edge.target!r}")
            continue
        src = node_by_id[edge.source]
        tgt = node_by_id[edge.target]
        src_ports = {p.id for p in src.outputs}
        tgt_ports = {p.id for p in tgt.inputs}
        if edge.sourceHandle and edge.sourceHandle not in src_ports:
            r.errors.append(
                f"Edge {edge.id!r}: source handle {edge.sourceHandle!r} not on node {src.id!r}"
            )
        if edge.targetHandle and edge.targetHandle not in tgt_ports:
            r.errors.append(
                f"Edge {edge.id!r}: target handle {edge.targetHandle!r} not on node {tgt.id!r}"
            )
        key = (edge.target, edge.targetHandle or "")
        input_ports_connected[key] = input_ports_connected.get(key, 0) + 1

    for node in graph.nodes:
        for port in node.inputs:
            if port.required and input_ports_connected.get((node.id, port.id), 0) == 0:
                r.errors.append(
                    f"Node {node.id!r} ({node.type}) is missing required input port {port.id!r}"
                )

    g = nx.DiGraph()
    for n in graph.nodes:
        g.add_node(n.id)
    for e in graph.edges:
        if e.source in node_by_id and e.target in node_by_id:
            g.add_edge(e.source, e.target)

    if not nx.is_directed_acyclic_graph(g):
        cycles = list(nx.simple_cycles(g))
        cycle_preview = " → ".join(cycles[0]) if cycles else "<unknown>"
        r.errors.append(f"Graph has a cycle: {cycle_preview}")

    for node in graph.nodes:
        if g.in_degree(node.id) == 0 and g.out_degree(node.id) == 0 and len(graph.nodes) > 1:
            r.warnings.append(f"Node {node.id!r} ({node.type}) is disconnected")

    return r


def _validate_node_config(node: FlowNode) -> list[str]:
    """Per-node config validation. Catches injection-shaped inputs early so
    /compile can return 422 instead of emitting dangerous code."""
    errors: list[str] = []
    cfg = node.config or {}

    if node.type == "transform.python":
        body = cfg.get("function_body", "")
        if not isinstance(body, str):
            errors.append(f"Node {node.id!r}: function_body must be a string")
        elif body.strip():
            try:
                tree = ast.parse(body)
            except SyntaxError as exc:
                errors.append(f"Node {node.id!r}: function_body is not valid Python: {exc}")
            else:
                if not any(
                    isinstance(n, ast.FunctionDef) and n.name == "transform"
                    for n in tree.body
                ):
                    errors.append(
                        f"Node {node.id!r}: function_body must define `def transform(df)`"
                    )

    elif node.type == "source.postgres":
        table = str(cfg.get("table", "") or "")
        query = str(cfg.get("query", "") or "")
        if not query and not table:
            errors.append(f"Node {node.id!r}: source.postgres needs either `table` or `query`")
        if table and not _IDENT_RE.match(table):
            errors.append(
                f"Node {node.id!r}: table {table!r} is not a valid identifier "
                "(letters/digits/underscore, optional schema prefix)"
            )
        if query:
            stripped = query.rstrip().rstrip(";")
            if ";" in stripped:
                errors.append(
                    f"Node {node.id!r}: query must be a single SQL statement "
                    "(no embedded `;`)"
                )

    return errors
