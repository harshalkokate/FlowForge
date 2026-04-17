<div align="center">

# ⚡ FlowForge

**Visual AI-Augmented ETL Pipeline Builder**

*Drag. Connect. Compile. Ship production Airflow, Spark, and dbt code in minutes.*

[![License: MIT](https://img.shields.io/badge/License-MIT-4F8EF7.svg?style=flat-square)](LICENSE)
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org)
[![React 18](https://img.shields.io/badge/react-18-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Powered by Claude](https://img.shields.io/badge/powered%20by-Claude-EC4899?style=flat-square)](https://www.anthropic.com)

</div>

---

## 🤔 Why FlowForge

Data engineers spend hours writing the same DAG boilerplate — imports, operators, XCom wiring, error handling, retries. Then a stakeholder asks to "just extract company names from this freeform text column" and suddenly you're stuck hand-rolling regex at 11pm.

**FlowForge compresses that loop.** Build your pipeline visually on an infinite canvas, drop in an **LLM Transform** node where the fuzzy work lives, and click Compile. You get back a real Airflow DAG — not a wrapper, not a runtime — that you can drop into your repo and review like any other code.

Think **ComfyUI for data pipelines**. Local-first. Code you own. No lock-in.

---

## ✨ Features

- 🎨 **Infinite node canvas** — React Flow, snap-to-grid, mini-map, pan, zoom
- 🧩 **Rich node library** — sources, transforms, sinks, control flow (see table below)
- 🤖 **LLM Transform node** — describe a column transformation in English, get deterministic Python back at compile time
- 🎯 **Multi-target code generation** — Airflow DAGs (shipping), PySpark jobs, dbt scaffolds
- 👀 **Live code preview** — Monaco editor in the bottom panel, syntax-highlighted, always current
- 🛡️ **Graph validation** — cycle detection, port type-checking, required-port enforcement before compile
- 🧠 **Self-healing codegen** — LLM output that fails to parse is re-prompted with its own traceback (up to 3 attempts)
- ⚡ **Cmd+K quick-add** — fuzzy node search, never touch the palette
- 🎨 **Industrial dark theme** — JetBrains Mono, electric-blue accents, category-colored edges
- 🐳 **One-command local dev** — `docker compose up` and you're live
- 🔐 **Local-first** — your API keys never leave the backend; no cloud required

---

## 🚀 Quick Start

### With Docker (recommended)

```bash
git clone https://github.com/your-org/flowforge && cd flowforge
cp .env.example .env      # add your ANTHROPIC_API_KEY
docker compose up
```

Then open **http://localhost:5173**. Backend API is on **http://localhost:8000** (try `/docs` for Swagger).

### Without Docker

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install && npm run dev
```

### Environment

```bash
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-20250514
CORS_ORIGINS=http://localhost:5173
```

---

## 🧩 Node Type Reference

| Node | Category | Purpose |
|---|---|---|
| `source.postgres` | 🔵 Ingestion | Read from a Postgres table or custom query |
| `source.s3` | 🔵 Ingestion | Read Parquet / CSV / JSON from S3 |
| `source.api` | 🔵 Ingestion | HTTP REST call → DataFrame |
| `source.bigquery` | 🔵 Ingestion | BigQuery table or query reader |
| `transform.sql` | 🟣 Transform | Inline SQL transformation |
| `transform.python` | 🟣 Transform | Custom Python function, DataFrame in/out |
| `transform.llm` | 🩷 **AI** | **Natural-language column transform, powered by Claude** |
| `transform.join` | 🟣 Transform | Join two DataFrames on configurable keys |
| `transform.filter` | 🟣 Transform | Row filter with expression builder |
| `transform.schema` | 🟣 Transform | Cast / rename / drop columns |
| `sink.postgres` | 🟢 Load | Write to Postgres (append / replace / upsert) |
| `sink.s3` | 🟢 Load | Write Parquet / CSV / JSON to S3 |
| `sink.bigquery` | 🟢 Load | Write to a BigQuery table |
| `sink.webhook` | 🟢 Load | POST JSON payload to an HTTP endpoint |
| `control.branch` | 🟡 Control | Conditional branching on column value |
| `control.merge` | 🟡 Control | Union / concat multiple DataFrames |
| `control.checkpoint` | 🟡 Control | Persist intermediate state to disk / cache |

Category palette: **Ingestion** `#3B82F6` · **Transform** `#8B5CF6` · **LLM** `#EC4899` · **Load** `#10B981` · **Control** `#F59E0B`

---

## 🤖 How the LLM Transform Works

The flagship node. You write an instruction like a coworker; FlowForge calls Claude **at compile time** (not runtime) and bakes deterministic Python into your DAG.

### 1. Configure the node

```json
{
  "input_column": "raw_contact_text",
  "output_columns": ["company_name", "email", "phone"],
  "instruction": "Extract company name, email, and phone from the raw text. Return null for any missing field.",
  "sample_rows": 5,
  "on_error": "null"
}
```

### 2. Click Compile — Claude generates a pure function

Behind the scenes FlowForge renders `backend/app/llm/prompts/transform_column.txt`, sends it with sample rows, AST-parses the response, and re-prompts up to 3× with `fix_code.txt` if it doesn't compile.

### 3. The output is a real Airflow DAG

```python
# GENERATED BY FLOWFORGE
# Generated at: 2026-04-17T14:22:11+00:00
# Pipeline: customer_contacts  Nodes: 3  Edges: 2  Target: airflow

from airflow import DAG
from airflow.operators.python import PythonOperator
import pandas as pd, logging, os

def task_n_llm(**context):
    """Task for node n-llm (transform.llm): Extract contact fields"""
    ti = context['ti']
    try:
        df = ti.xcom_pull(task_ids="task_n_pg", key="output")

        # LLM transform — generated by Claude at compile time
        # Instruction: 'Extract company name, email, and phone...'
        # Attempts: 1  Tokens in/out: 412/187
        import re
        def transform_row(value):
            if not isinstance(value, str):
                return {"company_name": None, "email": None, "phone": None}
            email = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", value)
            phone = re.search(r"\+?\d[\d\s().-]{7,}\d", value)
            company = value.split("\n")[0].strip() or None
            return {
                "company_name": company,
                "email": email.group(0) if email else None,
                "phone": phone.group(0) if phone else None,
            }

        records = df['raw_contact_text'].apply(transform_row).tolist()
        df = df.join(pd.DataFrame.from_records(records))
        ti.xcom_push(key="output", value=df)
    except Exception as e:
        logging.exception("Task task_n_llm failed: %s", e)
        raise

with DAG(dag_id='customer_contacts', schedule='0 9 * * *',
         start_date=datetime(2024, 1, 1), catchup=False) as dag:
    t_n_pg  = PythonOperator(task_id='task_n_pg',  python_callable=task_n_pg)
    t_n_llm = PythonOperator(task_id='task_n_llm', python_callable=task_n_llm)
    t_n_s3  = PythonOperator(task_id='task_n_s3',  python_callable=task_n_s3)
    t_n_pg >> t_n_llm >> t_n_s3
```

**No runtime LLM calls. No hidden magic.** The code is yours — commit it, review it, diff it, fork it. If Claude is unreachable at compile time, FlowForge emits a clearly-marked stub task so your DAG still imports cleanly.

---

## 🏗️ Architecture

```
┌──────────────┐   PipelineGraph JSON    ┌──────────────┐
│   Frontend   │  ─────────────────────> │   Backend    │
│  React Flow  │                         │   FastAPI    │
│   Zustand    │  <─ generated code ──── │   codegen/   │
│  Monaco      │                         │   + Claude   │
└──────────────┘                         └──────────────┘
```

- **Frontend** — React 18 + TypeScript + Vite + React Flow + Zustand + Tailwind + Monaco
- **Backend** — FastAPI + Pydantic + NetworkX (topo sort / cycle detection) + Jinja2 + Anthropic SDK
- **Codegen** — One abstract `BaseCodeGenerator`, one concrete generator per target (`airflow.py`, `spark.py`, `dbt.py`)

See [`CLAUDE.md`](CLAUDE.md) for the full architectural spec and hard rules.

---

## 🧪 Testing

```bash
cd backend && pytest                      # unit + snapshot tests
cd frontend && npm run test               # Vitest + RTL
cd e2e && npx playwright test             # drag → drop → compile
```

Snapshot fixtures live in `backend/tests/fixtures/*.json`. Regenerate with `pytest --snapshot-update`.

---

## 🤝 Contributing

1. **Fork** & create a feature branch: `git checkout -b feat/my-node-type`
2. **Read** [`CLAUDE.md`](CLAUDE.md) — the node schema, the codegen contract, and the hard rules are non-negotiable
3. **Add tests** — every new node type needs a fixture + snapshot
4. **Keep PRs small** — one node type, one generator target, or one UI slice per PR
5. **Run the full suite** before opening: `pytest && npm run test`
6. **Open a PR** with a before/after screenshot if the change is visible

Good first issues: adding a new `source.*` node, wiring a new sink target, improving prompts in `backend/app/llm/prompts/`.

---

## 📜 License

[MIT](LICENSE) © FlowForge contributors.

<div align="center">

**If FlowForge saved you an afternoon, drop a ⭐ — it really does help.**

</div>
