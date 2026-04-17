from fastapi import APIRouter

from app.models.pipeline import NodeTemplate, PortDefinition

router = APIRouter(tags=["templates"])


def _df_out() -> list[PortDefinition]:
    return [PortDefinition(id="out", name="output", dataType="dataframe", required=False)]


def _df_in() -> list[PortDefinition]:
    return [PortDefinition(id="in", name="input", dataType="dataframe", required=True)]


TEMPLATES: list[NodeTemplate] = [
    # Ingestion
    NodeTemplate(
        type="source.postgres",
        category="Ingestion",
        label="Postgres Source",
        description="Read from Postgres table or custom query",
        icon="Database",
        default_config={"host": "", "port": 5432, "database": "", "table": "", "query": ""},
        outputs=_df_out(),
    ),
    NodeTemplate(
        type="source.s3",
        category="Ingestion",
        label="S3 Source",
        description="Read Parquet/CSV/JSON from S3 path",
        icon="Cloud",
        default_config={"bucket": "", "key_prefix": "", "format": "parquet"},
        outputs=_df_out(),
    ),
    NodeTemplate(
        type="source.api",
        category="Ingestion",
        label="API Source",
        description="HTTP REST API call → DataFrame",
        icon="Globe",
        default_config={"url": "", "method": "GET", "headers": {}, "params": {}},
        outputs=_df_out(),
    ),
    NodeTemplate(
        type="source.bigquery",
        category="Ingestion",
        label="BigQuery Source",
        description="BigQuery table/query reader",
        icon="Database",
        default_config={"project": "", "dataset": "", "table": "", "query": ""},
        outputs=_df_out(),
    ),
    # Transform
    NodeTemplate(
        type="transform.sql",
        category="Transform",
        label="SQL Transform",
        description="SQL transformation (inline SQL string)",
        icon="FileCode",
        default_config={"sql": "SELECT * FROM input"},
        inputs=_df_in(),
        outputs=_df_out(),
    ),
    NodeTemplate(
        type="transform.python",
        category="Transform",
        label="Python Transform",
        description="Custom Python lambda with DataFrame in/out",
        icon="Code",
        default_config={"function_body": "def transform(df):\n    return df"},
        inputs=_df_in(),
        outputs=_df_out(),
    ),
    NodeTemplate(
        type="transform.llm",
        category="Transform",
        label="LLM Transform",
        description="AI-powered: LLM cleans/classifies/extracts from text",
        icon="Sparkles",
        default_config={
            "input_column": "",
            "output_columns": [],
            "instruction": "",
            "model": "claude-sonnet-4-20250514",
            "sample_rows": 5,
            "batch_size": 100,
            "on_error": "null",
        },
        inputs=_df_in(),
        outputs=_df_out(),
    ),
    NodeTemplate(
        type="transform.join",
        category="Transform",
        label="Join",
        description="Join two DataFrames on configurable keys",
        icon="GitMerge",
        default_config={"left_key": "", "right_key": "", "how": "inner"},
        inputs=[
            PortDefinition(id="left", name="left", dataType="dataframe", required=True),
            PortDefinition(id="right", name="right", dataType="dataframe", required=True),
        ],
        outputs=_df_out(),
    ),
    NodeTemplate(
        type="transform.filter",
        category="Transform",
        label="Filter",
        description="Row filter with expression builder",
        icon="Filter",
        default_config={"expression": ""},
        inputs=_df_in(),
        outputs=_df_out(),
    ),
    NodeTemplate(
        type="transform.schema",
        category="Transform",
        label="Schema",
        description="Cast columns, rename, drop",
        icon="Columns",
        default_config={"operations": []},
        inputs=_df_in(),
        outputs=_df_out(),
    ),
    # Load
    NodeTemplate(
        type="sink.postgres",
        category="Load",
        label="Postgres Sink",
        description="Write to Postgres (append/replace/upsert)",
        icon="Database",
        default_config={"host": "", "database": "", "table": "", "write_mode": "append"},
        inputs=_df_in(),
    ),
    NodeTemplate(
        type="sink.s3",
        category="Load",
        label="S3 Sink",
        description="Write Parquet/CSV/JSON to S3",
        icon="Upload",
        default_config={
            "bucket": "",
            "key_prefix": "",
            "format": "parquet",
            "write_mode": "append",
        },
        inputs=_df_in(),
    ),
    NodeTemplate(
        type="sink.bigquery",
        category="Load",
        label="BigQuery Sink",
        description="Write to BigQuery table",
        icon="Database",
        default_config={"project": "", "dataset": "", "table": "", "write_mode": "append"},
        inputs=_df_in(),
    ),
    NodeTemplate(
        type="sink.webhook",
        category="Load",
        label="Webhook Sink",
        description="POST JSON payload to HTTP endpoint",
        icon="Webhook",
        default_config={"url": "", "headers": {}},
        inputs=_df_in(),
    ),
    # Control
    NodeTemplate(
        type="control.branch",
        category="Control",
        label="Branch",
        description="Conditional branching (if/else on column value)",
        icon="GitBranch",
        default_config={"condition": ""},
        inputs=_df_in(),
        outputs=[
            PortDefinition(id="true", name="true", dataType="dataframe", required=False),
            PortDefinition(id="false", name="false", dataType="dataframe", required=False),
        ],
    ),
    NodeTemplate(
        type="control.merge",
        category="Control",
        label="Merge",
        description="Union/concat multiple DataFrames",
        icon="Merge",
        default_config={"strategy": "union"},
        inputs=[
            PortDefinition(id="a", name="a", dataType="dataframe", required=True),
            PortDefinition(id="b", name="b", dataType="dataframe", required=True),
        ],
        outputs=_df_out(),
    ),
    NodeTemplate(
        type="control.checkpoint",
        category="Control",
        label="Checkpoint",
        description="Persist intermediate state to disk/cache",
        icon="Save",
        default_config={"path": ""},
        inputs=_df_in(),
        outputs=_df_out(),
    ),
]


@router.get("/templates", response_model=list[NodeTemplate])
async def list_templates() -> list[NodeTemplate]:
    return TEMPLATES
