# CLAUDE.md — FlowForge: Visual AI-Augmented ETL Pipeline Builder

> This file is the single source of truth for Claude Code agents working on this project.
> Read it completely before writing a single line of code.

---

## 🧭 Project North Star

**FlowForge** is a local-first, node-based visual builder for data pipelines. Think ComfyUI — but instead of generating images, it compiles a visual graph into production-ready orchestration code:

- **Apache Airflow DAGs** (Python)
- **PySpark Jobs** (Python)
- **dbt Project scaffolds** (YAML + SQL)
- **Prefect Flows** (Python) *(stretch goal)*

The target user is a **data engineer** who wants to prototype and deploy pipelines 10x faster without sacrificing control over the generated code.

---

## 🏗️ Architecture Overview

```
flowforge/
├── CLAUDE.md                   ← You are here
├── README.md
├── .env.example
│
├── frontend/                   ← React + TypeScript SPA
│   ├── src/
│   │   ├── canvas/             ← React Flow node canvas
│   │   ├── nodes/              ← Node type definitions + UI components
│   │   ├── codegen/            ← Client-side code preview logic
│   │   ├── store/              ← Zustand global state
│   │   ├── api/                ← API client (calls backend)
│   │   ├── components/         ← Shared UI components
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                    ← FastAPI Python server
│   ├── app/
│   │   ├── main.py             ← FastAPI entry point
│   │   ├── routers/
│   │   │   ├── compile.py      ← POST /compile  → returns generated code
│   │   │   ├── validate.py     ← POST /validate → graph validation
│   │   │   └── templates.py    ← GET  /templates → node template library
│   │   ├── codegen/
│   │   │   ├── base.py         ← Abstract CodeGenerator class
│   │   │   ├── airflow.py      ← Airflow DAG generator
│   │   │   ├── spark.py        ← PySpark job generator
│   │   │   └── dbt.py          ← dbt scaffold generator
│   │   ├── llm/
│   │   │   ├── client.py       ← Anthropic SDK wrapper
│   │   │   └── prompts/        ← Prompt templates (.txt files)
│   │   └── models/
│   │       └── pipeline.py     ← Pydantic schemas for graph IR
│   ├── requirements.txt
│   └── pyproject.toml
│
└── docker-compose.yml          ← Local dev: frontend + backend + optional Airflow
```

---

## 🧩 Node System — The Core Abstraction

Every node in the canvas has a strict schema. This is the **Intermediate Representation (IR)** that the backend compiles from.

### Node Schema (TypeScript)

```typescript
interface FlowNode {
  id: string;                          // UUID
  type: NodeType;                      // see NodeType enum below
  label: string;                       // Display name
  position: { x: number; y: number };
  config: Record<string, unknown>;     // Node-specific config (see per-node docs)
  inputs: PortDefinition[];
  outputs: PortDefinition[];
}

interface PortDefinition {
  id: string;
  name: string;
  dataType: 'dataframe' | 'string' | 'integer' | 'boolean' | 'any';
  required: boolean;
}

interface FlowEdge {
  id: string;
  source: string;       // node id
  sourceHandle: string; // port id
  target: string;
  targetHandle: string;
}

interface PipelineGraph {
  id: string;
  name: string;
  target: 'airflow' | 'spark' | 'dbt';
  nodes: FlowNode[];
  edges: FlowEdge[];
  metadata: {
    created: string;
    description: string;
    schedule?: string;   // Airflow cron, e.g. "0 9 * * *"
  };
}
```

### Node Types

| NodeType              | Category    | Description                                              |
|-----------------------|-------------|----------------------------------------------------------|
| `source.postgres`     | Ingestion   | Read from Postgres table or custom query                 |
| `source.s3`           | Ingestion   | Read Parquet/CSV/JSON from S3 path                       |
| `source.api`          | Ingestion   | HTTP REST API call → DataFrame                           |
| `source.bigquery`     | Ingestion   | BigQuery table/query reader                              |
| `transform.sql`       | Transform   | SQL transformation (inline SQL string)                   |
| `transform.python`    | Transform   | Custom Python lambda with DataFrame in/out               |
| `transform.llm`       | Transform   | **AI-powered**: LLM cleans/classifies/extracts from text |
| `transform.join`      | Transform   | Join two DataFrames on configurable keys                 |
| `transform.filter`    | Transform   | Row filter with expression builder                       |
| `transform.schema`    | Transform   | Cast columns, rename, drop                               |
| `sink.postgres`       | Load        | Write to Postgres (append/replace/upsert)                |
| `sink.s3`             | Load        | Write Parquet/CSV/JSON to S3                             |
| `sink.bigquery`       | Load        | Write to BigQuery table                                  |
| `sink.webhook`        | Load        | POST JSON payload to HTTP endpoint                       |
| `control.branch`      | Control     | Conditional branching (if/else on column value)          |
| `control.merge`       | Control     | Union/concat multiple DataFrames                         |
| `control.checkpoint`  | Control     | Persist intermediate state to disk/cache                 |

---

## 🤖 The LLM Transform Node — Flagship Feature

This is what makes FlowForge different from any other visual ETL tool.

The `transform.llm` node lets a user write a plain-English instruction like:

> "Extract company name, email, and phone number from the `raw_text` column. If missing, return null."

FlowForge sends this + a sample of the column to Claude, which returns a **column-level transformation function** as Python code. That function is then embedded directly into the generated Airflow DAG or Spark job.

### LLM Transform Node Config

```json
{
  "input_column": "raw_contact_text",
  "output_columns": ["company_name", "email", "phone"],
  "instruction": "Extract company name, email, and phone...",
  "model": "claude-sonnet-4-20250514",
  "sample_rows": 5,
  "batch_size": 100,
  "on_error": "null"
}
```

### Prompt Engineering Convention

All LLM prompts live in `backend/app/llm/prompts/`. Never hardcode prompts inline. Each prompt file is a Jinja2 template:

- `transform_column.txt` — the main column transformation prompt
- `validate_schema.txt` — checks if output schema matches expectation
- `fix_code.txt` — self-healing: if generated code throws, re-prompt with traceback

---

## ⚙️ Code Generation Pipeline

When the user clicks **"Compile"**, the following happens:

```
Canvas State (PipelineGraph JSON)
         │
         ▼
POST /compile  (backend)
         │
         ▼
1. GraphValidator.validate(graph)
   - Check for cycles (DAGs only)
   - Validate all required ports connected
   - Type-check port connections
         │
         ▼
2. TopologicalSort → ordered node list
         │
         ▼
3. CodeGenerator(target).generate(sorted_nodes)
   - For each node: call node.render() → code snippet
   - LLM nodes: call Anthropic API for transform function
   - Stitch all snippets into final file
         │
         ▼
4. Return { code: string, warnings: string[], filename: string }
         │
         ▼
Frontend: render in Monaco editor with syntax highlighting
```

---

## 🔌 API Contract

### `POST /compile`

**Request:**
```json
{
  "graph": { ...PipelineGraph },
  "options": {
    "include_tests": true,
    "add_type_hints": true,
    "docstrings": true
  }
}
```

**Response:**
```json
{
  "code": "# Generated Airflow DAG\n...",
  "filename": "pipeline_customer_etl_dag.py",
  "target": "airflow",
  "warnings": [],
  "stats": {
    "nodes_compiled": 7,
    "llm_calls_made": 2,
    "estimated_lines": 184
  }
}
```

### `POST /validate`

Returns graph validation errors before compile. Use for real-time edge validation on canvas.

### `GET /templates`

Returns the full node template library (used to populate the left panel drag palette).

---

## 🎨 Frontend Architecture

**Stack:** React 18 + TypeScript + Vite + React Flow + Zustand + Tailwind CSS + Monaco Editor

### Canvas Rules
- Use **React Flow** (`@xyflow/react`) for the node canvas. Do not roll a custom canvas.
- Custom node components live in `frontend/src/nodes/[nodeType]/`. Each folder has:
  - `index.tsx` — the visual node component (extends React Flow's `NodeProps`)
  - `config.ts` — default config, port definitions, display metadata
  - `ConfigPanel.tsx` — the right-side panel form for editing node config
- Node colors follow a strict category palette (defined in `src/nodes/palette.ts`)
- Category colors: Ingestion=`#3B82F6` (blue), Transform=`#8B5CF6` (purple), Load=`#10B981` (green), Control=`#F59E0B` (amber), LLM=`#EC4899` (pink)

### State Management (Zustand)
The global store (`src/store/pipelineStore.ts`) contains:
```typescript
interface PipelineStore {
  graph: PipelineGraph;
  selectedNodeId: string | null;
  compileResult: CompileResult | null;
  isCompiling: boolean;
  // actions
  addNode: (type: NodeType, position: XYPosition) => void;
  updateNodeConfig: (nodeId: string, config: Partial<NodeConfig>) => void;
  deleteNode: (nodeId: string) => void;
  addEdge: (edge: FlowEdge) => void;
  compile: () => Promise<void>;
}
```

### UI Layout
```
┌─────────────────────────────────────────────────────────────┐
│  TopBar: [Logo] [Pipeline Name] [Target Selector] [Compile] │
├──────────┬──────────────────────────────────┬───────────────┤
│          │                                  │               │
│  Node    │      React Flow Canvas           │  Config       │
│  Palette │      (infinite canvas)           │  Panel        │
│  (left)  │                                  │  (right)      │
│          │                                  │               │
├──────────┴──────────────────────────────────┴───────────────┤
│  Code Preview Panel (Monaco Editor, collapsible bottom)      │
└─────────────────────────────────────────────────────────────┘
```

---

## 📐 Design System

The aesthetic is **"Industrial Dark"** — precision engineering tool vibes.

- **Background:** `#0A0A0F` (near-black with a blue tint)
- **Canvas grid:** subtle `#1a1a2e` dot grid pattern
- **Node cards:** `#12121C` background, `1px` border `#2a2a3e`, `8px` border-radius
- **Font:** `JetBrains Mono` for all code/labels, `DM Sans` for UI prose
- **Accent:** Electric blue `#4F8EF7` for active states, selections, CTAs
- **Error state:** `#EF4444`, **Warning:** `#F59E0B`, **Success:** `#10B981`
- Edges: gradient stroke from source category color → target category color

---

## 🧪 Testing Strategy

- **Backend unit tests:** `pytest` — one test file per codegen module (`test_airflow.py`, `test_spark.py`)
- **Test fixtures:** `tests/fixtures/` — JSON files of `PipelineGraph` objects, one per scenario
- **Snapshot tests:** Generated code is snapshot-tested. Run `pytest --snapshot-update` to regenerate.
- **Frontend:** Vitest + React Testing Library for node config forms
- **E2E:** Playwright — `e2e/` folder — drag-drop + compile happy path

```bash
# Run all tests
cd backend && pytest
cd frontend && npm run test
cd e2e && npx playwright test
```

---

## 🚀 Development Workflow

### Initial Setup

```bash
# 1. Clone and install
git clone <repo> flowforge && cd flowforge

# 2. Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env        # Add ANTHROPIC_API_KEY

# 3. Frontend
cd ../frontend
npm install

# 4. Run both
# Terminal 1:
cd backend && uvicorn app.main:app --reload --port 8000
# Terminal 2:
cd frontend && npm run dev
```

### Environment Variables

```bash
# .env (backend)
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-20250514
LOG_LEVEL=INFO
CORS_ORIGINS=http://localhost:5173
```

---

## 🛑 Hard Rules — Never Break These

1. **Never** put Anthropic API keys in frontend code. All LLM calls go through the backend.
2. **Never** generate code that executes user-defined strings as `eval()` — always use AST-based code generation.
3. **Never** hardcode prompt strings in `.py` files — always use the Jinja2 template files in `llm/prompts/`.
4. **Never** skip graph validation before compilation. Bad graphs should return 422, not 500.
5. **Never** let the canvas state drift from the Zustand store — React Flow's `onNodesChange`/`onEdgesChange` must always sync to the store.
6. **Always** add a `# GENERATED BY FLOWFORGE` header comment to every compiled output file with timestamp + node count.
7. **Always** include `try/except` blocks around LLM-generated transform functions in compiled Airflow tasks.

---

## 📋 Build Order (Phased Approach)

### Phase 1 — Foundation (Get Something Running)
- [ ] Backend: FastAPI skeleton + `/compile` stub endpoint
- [ ] Backend: Pydantic models for `PipelineGraph`
- [ ] Frontend: Vite + React Flow canvas with draggable nodes
- [ ] Frontend: Zustand store wired to React Flow
- [ ] Basic node types: `source.postgres`, `transform.python`, `sink.s3`
- [ ] Airflow DAG generator (no LLM yet)
- [ ] Monaco editor code preview panel

### Phase 2 — The Magic
- [ ] `transform.llm` node (the flagship)
- [ ] Anthropic SDK integration in backend
- [ ] Prompt templates for column transformation
- [ ] LLM-generated code embedded in Airflow output
- [ ] Graph validation (cycle detection, port type checking)
- [ ] Config panels for all node types

### Phase 3 — Polish + Power
- [ ] PySpark code generator
- [ ] dbt scaffold generator
- [ ] Export to file download
- [ ] Pipeline save/load (localStorage → JSON file)
- [ ] Node search + quick-add (Cmd+K)
- [ ] Mini-map
- [ ] Undo/redo (Zustand middleware)
- [ ] Dark/light theme

### Phase 4 — Deploy Story
- [ ] Docker Compose: frontend + backend
- [ ] One-command deploy to Railway / Fly.io
- [ ] Sample pipelines in `examples/` directory

---

## 💡 Claude Code Tips for This Project

When using Claude Code on this repo:

- **For new node types:** Ask Claude Code to add a full node by saying `"Add a source.kafka node following the exact same pattern as source.postgres"`. The patterns are explicit enough for one-shot generation.
- **For code generation logic:** The `backend/app/codegen/airflow.py` file has extensive comments explaining the AST generation approach. Read it before modifying.
- **For LLM prompts:** Iterate on prompts in isolation using `scripts/test_prompt.py` before wiring them to the API.
- **For React Flow custom nodes:** All nodes extend the same base component. Run `npm run storybook` to preview nodes in isolation.
- **Debugging compilation:** Use `POST /compile` with a fixture JSON from `tests/fixtures/` using HTTPie or the built-in `/docs` Swagger UI.

---

## 🧠 Key Dependencies

### Backend
| Package | Version | Purpose |
|---------|---------|---------|
| `fastapi` | `^0.115` | Web framework |
| `anthropic` | `^0.40` | Claude API SDK |
| `pydantic` | `^2.0` | Data validation / IR schemas |
| `networkx` | `^3.3` | Graph algorithms (topo sort, cycle detection) |
| `jinja2` | `^3.1` | Prompt template rendering |
| `uvicorn` | `^0.30` | ASGI server |

### Frontend
| Package | Version | Purpose |
|---------|---------|---------|
| `@xyflow/react` | `^12` | Node canvas |
| `zustand` | `^5` | State management |
| `@monaco-editor/react` | `^4` | Code preview |
| `tailwindcss` | `^3` | Styling |
| `lucide-react` | `latest` | Icons |
| `react-hot-toast` | `^2` | Notifications |

---