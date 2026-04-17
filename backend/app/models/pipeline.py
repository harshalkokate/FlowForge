from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field

DataType = Literal["dataframe", "string", "integer", "boolean", "any"]
Target = Literal["airflow", "spark", "dbt"]

NodeType = Literal[
    "source.postgres",
    "source.s3",
    "source.api",
    "source.bigquery",
    "transform.sql",
    "transform.python",
    "transform.llm",
    "transform.join",
    "transform.filter",
    "transform.schema",
    "sink.postgres",
    "sink.s3",
    "sink.bigquery",
    "sink.webhook",
    "control.branch",
    "control.merge",
    "control.checkpoint",
]


class Position(BaseModel):
    x: float
    y: float


class PortDefinition(BaseModel):
    id: str
    name: str
    dataType: DataType
    required: bool = False


class FlowNode(BaseModel):
    id: str
    type: NodeType
    label: str
    position: Position
    config: dict[str, Any] = Field(default_factory=dict)
    inputs: list[PortDefinition] = Field(default_factory=list)
    outputs: list[PortDefinition] = Field(default_factory=list)


class FlowEdge(BaseModel):
    id: str
    source: str
    sourceHandle: str
    target: str
    targetHandle: str


class PipelineMetadata(BaseModel):
    created: str
    description: str = ""
    schedule: str | None = None


class PipelineGraph(BaseModel):
    id: str
    name: str
    target: Target
    nodes: list[FlowNode] = Field(default_factory=list)
    edges: list[FlowEdge] = Field(default_factory=list)
    metadata: PipelineMetadata


class CompileOptions(BaseModel):
    include_tests: bool = False
    add_type_hints: bool = True
    docstrings: bool = True


class CompileRequest(BaseModel):
    graph: PipelineGraph
    options: CompileOptions = Field(default_factory=CompileOptions)


class CompileStats(BaseModel):
    nodes_compiled: int = 0
    llm_calls_made: int = 0
    estimated_lines: int = 0


class CompileResponse(BaseModel):
    code: str
    filename: str
    target: Target | None = None
    warnings: list[str] = Field(default_factory=list)
    stats: CompileStats = Field(default_factory=CompileStats)


class ValidateResponse(BaseModel):
    valid: bool
    errors: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class PreviewTransformRequest(BaseModel):
    instruction: str
    input_column: str
    output_columns: list[str]
    sample_rows: list[dict[str, Any]] = Field(default_factory=list)


class PreviewTransformResponse(BaseModel):
    code: str
    attempts: int
    input_tokens: int
    output_tokens: int


class NodeTemplate(BaseModel):
    type: NodeType
    category: Literal["Ingestion", "Transform", "Load", "Control"]
    label: str
    description: str
    icon: str
    default_config: dict[str, Any] = Field(default_factory=dict)
    inputs: list[PortDefinition] = Field(default_factory=list)
    outputs: list[PortDefinition] = Field(default_factory=list)
