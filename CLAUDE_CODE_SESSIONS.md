# FlowForge — Claude Code Vibe Session Guide

> Copy-paste these prompts into Claude Code (`claude`) to build the entire project.
> Run them in order. Each prompt builds on the last.

---

## ⚡ Prerequisites

```bash
# Install Claude Code if you haven't already
npm install -g @anthropic-ai/claude-code

# Create your project directory
mkdir flowforge && cd flowforge

# Launch Claude Code
claude
```

---

## 🚀 Session 1 — Project Scaffold

Paste this as your **first message** to Claude Code:

```
Initialize a full-stack project called FlowForge. Here's what I need:

1. Create the exact folder structure from CLAUDE.md (I'll paste it after)
2. Set up the BACKEND:
   - FastAPI app in backend/app/main.py with CORS middleware
   - Pydantic models in backend/app/models/pipeline.py matching the FlowNode, FlowEdge, and PipelineGraph schemas exactly as specified
   - A /compile POST endpoint stub in backend/app/routers/compile.py that accepts a PipelineGraph and returns {"code": "", "filename": "", "warnings": []}
   - A /validate POST endpoint stub
   - A /templates GET endpoint that returns a hardcoded list of all 17 node types
   - requirements.txt with: fastapi, uvicorn, anthropic, pydantic, networkx, jinja2, python-dotenv, pytest
   - pyproject.toml configured for pytest

3. Set up the FRONTEND:
   - Vite + React + TypeScript project in frontend/
   - Install: @xyflow/react, zustand, @monaco-editor/react, tailwindcss, lucide-react, react-hot-toast
   - Tailwind configured with the dark theme color palette (background #0A0A0F, accent #4F8EF7)
   - Import JetBrains Mono and DM Sans from Google Fonts in index.html
   - App.tsx with the 4-panel layout: TopBar, left NodePalette, center ReactFlow canvas, right ConfigPanel, bottom code Monaco editor

4. Create a .env.example with ANTHROPIC_API_KEY placeholder
5. Create a docker-compose.yml with frontend (port 5173) and backend (port 8000) services

After scaffolding, verify both servers start without errors.
```

---

## 🧩 Session 2 — Node System + Canvas

```
Now build the core node system for FlowForge. Reference CLAUDE.md for all schemas.

1. Create frontend/src/nodes/palette.ts with category colors:
   - Ingestion: #3B82F6, Transform: #8B5CF6, Load: #10B981, Control: #F59E0B, LLM: #EC4899

2. Build a BaseNode component (frontend/src/nodes/BaseNode.tsx) that:
   - Has a colored left border based on category
   - Shows node type icon (use lucide-react), label, and category pill
   - Has input handles on the left and output handles on the right (React Flow handles)
   - Shows a subtle glow on selection (CSS box-shadow using category color)
   - Renders on the dark canvas cleanly

3. Build these 5 starter nodes as custom React Flow node types, each with a BaseNode wrapper:
   - source.postgres (icon: Database, fields: host, port, database, table, query)
   - source.s3 (icon: Cloud, fields: bucket, key_prefix, format: parquet|csv|json)
   - transform.python (icon: Code, fields: function_body multiline textarea)
   - transform.llm (icon: Sparkles, PINK color, fields: input_column, output_columns, instruction textarea)
   - sink.s3 (icon: Upload, fields: bucket, key_prefix, format, write_mode: append|overwrite)

4. Build the NodePalette (left panel):
   - Groups nodes by category (collapsible sections)
   - Each node type is a draggable card showing icon + name + description
   - Drag onto canvas creates a new node at drop position

5. Build the Zustand pipelineStore with all actions from CLAUDE.md

6. Wire React Flow onNodesChange, onEdgesChange, onConnect to the Zustand store

7. Add connection validation: only allow edges where source output dataType matches target input dataType (or either is 'any')

The canvas should feel like ComfyUI — dark, dense, professional. Nodes should have satisfying snap-to-grid behavior (grid size: 20px).
```

---

## 🤖 Session 3 — Airflow Code Generator

```
Build the Airflow DAG code generator for FlowForge backend.

1. Create backend/app/codegen/base.py:
   - Abstract BaseCodeGenerator class with abstract method generate(graph: PipelineGraph) -> str
   - Shared utilities: sanitize_id(name: str) -> valid Python identifier, indent(code: str, levels: int) -> str

2. Create backend/app/codegen/airflow.py:
   - AirflowCodeGenerator(BaseCodeGenerator)
   - Use networkx to topologically sort the graph nodes
   - For each node, render a PythonOperator or appropriate Airflow operator
   - Generate the full DAG file with proper imports, DAG definition, task dependencies
   - Map node types to operators:
     * source.postgres → PythonOperator calling a pandas read_sql function
     * source.s3 → PythonOperator calling pandas read_parquet/csv
     * transform.python → PythonOperator with user's function_body inlined
     * transform.llm → PythonOperator with a placeholder that calls an LLM client (we'll fill this in next session)
     * sink.s3 → PythonOperator calling df.to_parquet/csv
   - Pass data between tasks using XCom (ti.xcom_push / ti.xcom_pull)
   - Wrap every task function body in try/except that logs errors
   - Add the # GENERATED BY FLOWFORGE header comment with timestamp

3. Create backend/app/codegen/graph_validator.py:
   - validate(graph) raises ValidationError with list of issues
   - Check: no cycles (networkx has_cycle), all required input ports connected, no orphan nodes, valid node types
   - Return warnings (non-blocking) vs errors (blocking)

4. Wire /compile endpoint to actually use AirflowCodeGenerator
   - If target == "airflow": use AirflowCodeGenerator
   - Run validator first, return 422 with error list if validation fails

5. Write pytest tests in backend/tests/:
   - test_airflow.py: test with 3 fixture JSON graphs (simple 2-node, complex 5-node, invalid graph)
   - test_validator.py: test cycle detection, missing port, orphan node
   - Put fixture graphs in backend/tests/fixtures/

Show me the generated code for a 3-node pipeline: postgres source → python transform → s3 sink.
```

---

## ✨ Session 4 — The LLM Transform Node (The Magic)

```
Now build the flagship feature: the LLM Transform node that generates Python code using Claude.

BACKEND:

1. Create backend/app/llm/client.py:
   - AnthropicClient wrapper class
   - Method: generate_transform_function(instruction: str, input_column: str, output_columns: list[str], sample_rows: list[dict]) -> str
   - Returns a Python function string like: def transform_row(text: str) -> dict:
   - Retries up to 3 times if the returned code has syntax errors (use ast.parse to check)
   - Logs token usage

2. Create backend/app/llm/prompts/transform_column.txt (Jinja2 template):
   You are a Python data engineering expert. Generate ONLY a Python function with NO explanation.

   The function signature must be:
   def transform_row({{ input_column }}: str) -> dict:

   It must return a dict with these exact keys: {{ output_columns | join(', ') }}
   If a value cannot be extracted, return None for that key.

   Instruction: {{ instruction }}

   Sample data from the column (for reference only):
   {% for row in sample_rows %}
   - {{ row }}
   {% endfor %}

   Return ONLY the function. No imports. No explanation. No markdown.

3. Create backend/app/llm/prompts/fix_code.txt for self-healing:
   The following Python function has an error. Fix it and return ONLY the corrected function.
   Error: {{ error }}
   Original code:
   {{ code }}

4. In airflow.py, update the transform.llm node renderer:
   - Call AnthropicClient.generate_transform_function() during compilation
   - Embed the returned function directly into the DAG file
   - Wrap calls in df['col'].apply(transform_row) pattern
   - Add a comment showing the original instruction above the function

FRONTEND:

5. Build the transform.llm ConfigPanel (frontend/src/nodes/transform.llm/ConfigPanel.tsx):
   - Input column selector (dropdown from upstream node's inferred schema)
   - Output columns: dynamic list where user types column names + expected types
   - Big textarea for the natural language instruction
   - "Preview Function" button that calls POST /preview-transform to show the generated Python function in a mini Monaco editor before compiling
   - Token usage estimate display

6. Add POST /preview-transform endpoint that calls the LLM and returns just the function (not a full DAG)

The LLM node should feel powerful but approachable. The instruction textarea should have example placeholder text:
"Extract the customer's name, email address, and order total from this raw support ticket text. Return null for any field not found."
```

---

## 🎨 Session 5 — UI Polish + Code Preview

```
Polish the FlowForge UI to feel like a professional engineering tool.

1. TopBar component:
   - FlowForge logo (use a stylized ⚡ or custom SVG — make it look sharp)
   - Editable pipeline name (click to edit inline)
   - Target selector: pill buttons for [Airflow] [PySpark] [dbt]
   - "Compile" button: electric blue, with loading spinner during compilation
   - Stats badge: "7 nodes · 6 edges" updated in real-time

2. Canvas improvements:
   - Animated edge gradients (source node color → target node color)
   - Node minimap in bottom-right corner (React Flow MiniMap, styled dark)
   - Empty canvas state: dashed border + "Drag nodes from the left panel to begin" message with a subtle animated arrow
   - Background: dot grid using React Flow Background component with #1a1a2e dots

3. Code Preview Panel (bottom):
   - Monaco Editor with dark theme, read-only
   - "Copy" button and "Download .py" button in the top-right corner
   - Smooth slide-up animation when compile result arrives
   - Tabs if multiple files are generated (e.g., DAG file + requirements file)
   - Show compilation stats: "✓ Compiled in 1.2s · 7 nodes · ~184 lines · 2 LLM calls"

4. ConfigPanel (right panel):
   - Shows "Select a node to configure" when nothing is selected
   - Animates in/out smoothly when node is selected/deselected
   - Each config field has a label, helper text, and appropriate input type
   - Show port information at the bottom: input ports list + output ports list with their data types

5. Notifications:
   - react-hot-toast for: compile success, compile error, validation warnings
   - Toast style matches the dark theme (dark background, appropriate accent color)

6. Add keyboard shortcuts:
   - Cmd+Enter: Compile
   - Cmd+Z / Cmd+Shift+Z: Undo/redo (implement in Zustand with a history stack)
   - Delete/Backspace: Delete selected node(s)
   - Cmd+K: Open node search modal (filter all 17 node types, click to add to center of canvas)
   - Escape: Deselect all

Make it feel like Figma meets terminal. Every pixel should feel intentional.
```

---

## 💾 Session 6 — Save/Load + Examples

```
Add pipeline persistence and example pipelines to FlowForge.

1. Save/Load system:
   - "Save" button in TopBar → downloads pipeline as flowforge_[name].json
   - "Load" button → file picker that accepts .json, parses as PipelineGraph, loads into canvas
   - Auto-save to localStorage every 30 seconds (debounced) — show "Saved" indicator
   - On startup, check localStorage for last pipeline, offer "Restore last session?" toast

2. Create 3 example pipelines in frontend/src/examples/:
   
   a) customer_data_cleanup.json:
      S3 source (raw CSV) → LLM transform (extract name/email from messy text) → Postgres sink
   
   b) sales_reporting.json:
      Postgres source (orders table) → SQL transform (aggregate by day) → Python transform (add metrics) → S3 sink (Parquet)
   
   c) api_to_warehouse.json:
      API source (REST endpoint) → Python transform (normalize JSON) → Join with Postgres dimension table → BigQuery sink

3. "Examples" dropdown in TopBar showing the 3 pipelines with descriptions
   - Clicking loads it onto the canvas with a nice fade-in animation

4. Export options panel (modal triggered by "..." menu next to Compile):
   - Export as Airflow DAG (.py)
   - Export as PySpark job (.py) [calls /compile with target=spark — even if spark generator is a stub]
   - Export pipeline definition (.json)
   - Copy generated code to clipboard

5. Add PySpark stub generator in backend/app/codegen/spark.py:
   - Returns a well-commented stub with TODO markers for each node
   - So the export works but makes it clear it's a stub

After this session, FlowForge should be fully demo-able end-to-end.
```

---

## 🧪 Session 7 — Tests + README

```
Write tests and documentation to make FlowForge production-ready for GitHub.

1. Backend tests (target: 80% coverage):
   - backend/tests/test_airflow.py: test all 5 node types render correctly, test full pipeline compilation
   - backend/tests/test_validator.py: test all validation error cases
   - backend/tests/test_llm_client.py: mock the Anthropic API, test retry logic, test syntax validation
   - backend/tests/test_api.py: FastAPI TestClient tests for /compile, /validate, /templates

2. Frontend tests:
   - frontend/src/nodes/__tests__/: test each node's default config and port definitions
   - frontend/src/store/__tests__/: test Zustand store actions
   - Use Vitest

3. Write a stunning README.md:
   - Hero section: "FlowForge — Visual AI-Augmented ETL Pipeline Builder"
   - Animated GIF placeholder: [DEMO GIF - add after recording]
   - "Why FlowForge?" section (the pain point + solution)
   - Quick start (5 commands to running)
   - Node type reference table
   - "How the LLM Transform Works" section with code example
   - Contributing guide
   - License (MIT)
   
   Make the README compelling enough to earn GitHub stars. Use emojis strategically, not excessively.

4. Add a GitHub Actions workflow (.github/workflows/ci.yml):
   - On push to main: run backend pytest, run frontend vitest
   - On PR: run both + check code formatting (black for Python, prettier for TS)

5. Final cleanup:
   - Add .gitignore (Python, Node, .env files)
   - Add pre-commit hooks config (.pre-commit-config.yaml): black, isort, prettier
   - Ensure docker-compose.yml works end-to-end with just: docker compose up
```

---

## 🎯 Power Tips for Your Vibe Session

### When Claude Code Gets Confused
If a session loses context, paste this re-orientation prompt:
```
Read CLAUDE.md in the project root completely before continuing.
We are building FlowForge, a ComfyUI-style visual ETL pipeline builder.
Current status: [describe where you are]
Continue from where we left off.
```

### Running Individual Sessions Later
Each session is designed to be independently resumable:
```bash
cd flowforge
claude "Read CLAUDE.md, then continue with Session 4 - the LLM Transform node. The sessions before it are complete."
```

### Debugging Generated Code
```bash
# Test the compile endpoint directly
cd backend && python -c "
import json, asyncio
from app.codegen.airflow import AirflowCodeGenerator
graph = json.load(open('tests/fixtures/simple_pipeline.json'))
gen = AirflowCodeGenerator()
print(gen.generate(graph))
"
```

### Adding a New Node Type Later
Tell Claude Code:
```
Add a new node type: source.kafka
- Follow the exact same file structure as source.postgres in frontend/src/nodes/source.postgres/
- Config fields: bootstrap_servers, topic, group_id, start_offset (earliest|latest)
- Output port: dataframe
- In backend: add to templates list, add renderer in airflow.py that generates a Kafka consumer task
- Add icon: use the 'Radio' icon from lucide-react
```

---

## ✅ Definition of Done

FlowForge is ready to ship when:
- [ ] User can drag 3+ nodes onto canvas, connect them, and click Compile
- [ ] Airflow DAG is generated and displayed in Monaco editor
- [ ] LLM Transform node calls Claude and embeds generated function in DAG
- [ ] Pipeline can be saved to JSON and reloaded
- [ ] 3 example pipelines work end-to-end
- [ ] All tests pass (`pytest` + `vitest`)
- [ ] `docker compose up` starts the full stack
- [ ] README is compelling and accurate

---

*FlowForge — where visual design meets data infrastructure*
