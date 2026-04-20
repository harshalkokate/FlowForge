# FlowForge — Full Repo Code Review

Reviewed on `main` @ `488a07e` with uncommitted edit in `backend/tests/fixtures/simple_pipeline.json`.
Scope: backend/, frontend/, docker-compose.yml, .env handling, tests.
Findings scored against project [claude.md](./claude.md) Hard Rules and architecture spec.

Severities:
- **Critical** — hard-rule violation, security risk, or broken-at-HEAD.
- **Warning** — real bug or design gap users will hit.
- **Info** — nit / follow-up / future-proofing.

> **Note on `.env` handling** — the `.env` file currently contains two `echo` shell commands rather than dotenv-formatted assignments. `.env` is gitignored (`.gitignore:1`) and untracked, so the key is not in git history and cannot leak via push. Worth fixing the file format (the app won't read `ANTHROPIC_API_KEY` as written), but it's hygiene, not a security finding.

---

## Critical

### C1. `transform.python` embeds user code without AST validation
- File: `backend/app/codegen/airflow.py:264-276`
- claude.md Hard Rule #2: *"Never generate code that executes user-defined strings as `eval()` — always use AST-based code generation."*
- `_body_transform_python` reads `config.function_body` and string-concatenates it into the DAG verbatim. Compare with `llm/client.py:108-110` which does `ast.parse()` + `_assert_defines_transform_row` on LLM output. The same discipline must apply to user-supplied Python.
- Fix: call `ast.parse(body)` and walk the AST to assert a `def transform(df)` exists. On failure, reject at `/validate` (422), not at runtime.

### C2. Frontend node registry only implements 10 of the 17 spec'd node types
- File: `frontend/src/nodes/registry.ts:13-24`
- claude.md "Node Types" table lists 17 types. Registry is missing: `source.bigquery`, `transform.filter`, `transform.schema`, `transform.llm` implementation exists but backend codegen does not (see C3), `sink.webhook`, `control.branch`, `control.merge`, `control.checkpoint`.
- Users dragging any of these from the palette (if they appear) hit undefined behavior; example JSONs referencing them won't round-trip.
- Fix: either implement the missing node folders, or prune `NodeType` in `backend/app/models/pipeline.py` and `frontend/src/nodes/types.ts` to only what's shipped.

### C3. Airflow codegen only dispatches 4 node types; the rest emit `raise NotImplementedError`
- File: `backend/app/codegen/airflow.py:127-137`
- `dispatch` maps only `source.postgres`, `source.s3`, `transform.python`, `sink.s3` (+ `transform.llm` handled separately). Every other valid graph compiles to a DAG whose tasks raise at runtime — but validation at `/validate` and `/compile` currently returns 200.
- This contradicts claude.md Hard Rule #4 (*"Never skip graph validation before compilation. Bad graphs should return 422, not 500."*) in spirit — the graph is "valid" but un-renderable.
- Fix: add a pre-compile check that every node type has a renderer for the requested target; return 422 otherwise.

### C4. Uncommitted fixture change breaks the backend test suite
- File: `backend/tests/fixtures/simple_pipeline.json` (unstaged diff)
- The fixture was wrapped from a bare `PipelineGraph` into `{"graph": {...}, "options": {...}}`, but `backend/tests/conftest.py:13-14` still does `PipelineGraph.model_validate_json(...)` on the raw file.
- Result: `simple_graph` fixture fails validation → every test consuming it errors before assertions run. The sister fixtures `complex_pipeline.json` / `invalid_pipeline.json` were not updated, so the set is also internally inconsistent.
- Fix: revert the wrap (preferred — fixtures represent the model, not API request bodies), or update `conftest._load` to unwrap and convert the other two fixtures to match.

### C5. No rate limiting on endpoints that call the Anthropic API
- Files: `backend/app/routers/compile.py:23-27`, `backend/app/routers/preview.py:19`.
- `/compile` can invoke N LLM calls per request (one per `transform.llm` node, each retrying up to 3× per `llm/client.py`). `/preview-transform` is a single-click LLM invocation. Both are unauthenticated and unthrottled.
- Combined with W6 (docker ports on `0.0.0.0`) this is a cost-abuse footgun even in dev.
- Fix: add per-IP throttling (e.g. `slowapi`) on both routes, and cap `transform.llm` count per graph in the validator.

### C6. Prompt-injection surface in `transform.llm`
- Files: `backend/app/llm/prompts/transform_column.txt:9`, `backend/app/llm/client.py:85-98`, `backend/app/routers/preview.py:19-24`.
- User `instruction` is dropped into the Jinja template without guardrails. The LLM's output is then `ast.parse`d but not content-filtered: `ast.parse` accepts `import requests; requests.post(...)`. A malicious instruction can steer the model to emit exfiltration code that passes syntactic validation and gets embedded into the generated DAG.
- Fix: (a) add an explicit "do not import modules; do not make network calls; only define `transform_row`" clause to the prompt, and (b) AST-walk the returned code to reject `Import`/`ImportFrom`/`Call` to `open`/`exec`/`__import__`, or allow-list a small set of safe names.

### C7. User-supplied SQL is embedded verbatim in the generated DAG
- File: `backend/app/codegen/airflow.py:239-242`
- `config.query` is Python-escaped via `!r`, which prevents Python-injection but not SQL-injection — the resulting `pd.read_sql('<user-sql>', engine)` executes whatever SQL the user typed, including `; DROP TABLE ...`. Same shape applies to `table` when interpolated into `read_sql_table`.
- This is the *generated* DAG's problem, not the server's, but it's a visible sharp edge because the UI exposes a free-text SQL field. At minimum the graph validator should whitelist identifiers for `table` and reject multi-statement `query` values; a UI warning on the SQL node is the cheap mitigation.

---

## Warning

### W1. Graph validator never checks port `dataType` compatibility
- File: `backend/app/codegen/graph_validator.py:34-62`
- `PortDefinition.dataType` is part of the IR (claude.md §"Node Schema"), but the validator only checks that handle IDs exist. A `string` → `dataframe` edge is accepted silently.
- Fix: in the edge loop, resolve both ports and flag mismatches unless one side is `any`.

### W2. `updateNodeConfig` does not push an undo/redo snapshot
- File: `frontend/src/store/pipelineStore.ts:222-230` (the `updateNodeConfig` action)
- `addNode`, `deleteNode`, `addEdge`, `onConnect` all call `pushHistory()`. `updateNodeConfig` does not, so config edits are invisible to Cmd-Z — inconsistent with the rest of the store.
- Fix: call `pushHistory()` before `set(...)` in `updateNodeConfig`, optionally debouncing for per-keystroke edits.

### W3. Missing `validate_schema.txt` prompt template
- Dir: `backend/app/llm/prompts/`
- claude.md §"Prompt Engineering Convention" enumerates three templates; only `transform_column.txt` and `fix_code.txt` exist. Either add the schema-check template and wire it into `client.py`, or remove the reference from claude.md.

### W4. SSRF exposure in `source.api` and `sink.webhook` URLs
- Files: `backend/app/routers/templates.py:36-44, 159-167`
- Generated DAGs will hit whatever URL the user typed. When run on a cloud worker, that includes `169.254.169.254`, internal metadata services, private subnets, etc.
- Fix: validate URLs at compile time — reject hostnames that resolve to `is_private`, `is_loopback`, or `is_link_local`. Document this is "public HTTP only" in the node UI.

### W5. Hardcoded DAG `start_date` frozen at 2024-01-01
- File: `backend/app/codegen/airflow.py:197`
- `start_date=datetime(2024, 1, 1)` plus `catchup=False` is technically safe, but any user turning catchup back on gets a surprise backfill spanning years.
- Fix: parse `graph.metadata.created` to a datetime or add `metadata.start_date`.

### W6. Docker Compose binds ports to `0.0.0.0` by default
- File: `docker-compose.yml`
- Combined with C5 (no rate limit, no auth), any `docker compose up` on a machine with a routable IP exposes the LLM endpoint to the internet.
- Fix: `"127.0.0.1:8000:8000"` / `"127.0.0.1:5173:5173"` unless a `HOST_BIND` env var is set.

### W7. Snapshot tests claimed but absent
- claude.md §"Testing Strategy": *"Generated code is snapshot-tested. Run `pytest --snapshot-update` to regenerate."*
- Neither `syrupy` nor `pytest-snapshot` is listed in `backend/requirements.txt`, and no `__snapshots__` directory exists. Codegen regressions will slip silently.
- Fix: add `syrupy`, snapshot at least `test_airflow.test_simple_pipeline_renders` and `test_complex_pipeline_renders`.

### W8. Missing port-dataType / multi-edge / type-mismatch fixtures
- Dir: `backend/tests/fixtures/`
- Current fixtures cover only "happy path + cycle". Add fixtures for: type-mismatched edges (pairs with W1), a node with duplicate incoming edges to one required port, and an orphan node in an otherwise connected graph. Each should exercise a distinct validator error message.

### W9. Fragile popover cleanup in `ExamplesMenu` and `ExportMenu`
- Files: `frontend/src/components/ExamplesMenu.tsx:19-21`, `frontend/src/components/ExportMenu.tsx:48-59`.
- `setTimeout(() => document.addEventListener(...))` returns a timer ID that's never captured, so the effect's cleanup cannot cancel it. If `open` flips false before the timer fires, a listener is installed and never removed on that cycle.
- Fix: capture the timer ID and `clearTimeout` it in the cleanup, or attach the listener synchronously and bail out on the click that opened the menu.

---

## Info

- **`ConfigPanel` re-renders the whole canvas on every keystroke** — `frontend/src/components/ConfigPanel.tsx:59` calls `updateNodeConfig` per change; consider local draft state + commit-on-blur for large graphs.
- **`fix_code.txt` loses the original instruction** — `backend/app/llm/client.py:122-124` renders only `error` + `code`; self-healing is stronger if the original `instruction` is passed through.
- **CORS `allow_methods=["*"]`/`allow_headers=["*"]`** — `backend/app/main.py:22-28`. Acceptable for local dev; narrow to `["GET","POST"]` and `["Content-Type"]` when the origin list is tightened.
- **LLM model is global, not per-node** — `backend/app/llm/client.py:24`. claude.md's `transform.llm` config schema allows `"model"`; it's currently ignored.
- **Isolated nodes are warnings, not errors** — `graph_validator.py:76-78`. For multi-node graphs an orphan is almost always a mistake; promoting to error would catch disconnected-subgraph bugs.
- **`test_edge_to_missing_node` / `test_orphan_emits_warning`** — `backend/tests/test_validator.py`. Assert on substring only; tightening to exact-count + node-id mention would catch refactor regressions.
- **`test_topo_order_respects_dependencies`** — `backend/tests/test_airflow.py:66-71`. Uses `code.find(...)` with `0 < src_idx < sink_idx`; `find` returns `-1` on miss, which would silently satisfy `< sink_idx` if both missed. Use `assert "def task_n_src" in code` first.
- **`source.api`/`sink.bigquery`/etc. config forms ship without backend renderers** — a user who builds such a pipeline sees green validation, then a runtime `NotImplementedError` in the compiled DAG. Covered by C3 but worth surfacing in the UI now.

---

## Not an issue (verified claims rejected during review)

- **Claim**: "LLM-generated transform call is not wrapped in try/except, violating claude.md Hard Rule #7."
  Verified false — `backend/app/codegen/airflow.py:114-121` wraps the entire task body (including the `df[col].apply(transform_row)` call and the XCom push) in `try/except` with logging and re-raise. Rule #7 is satisfied.
- **Claim**: ".env is committed to git, leaking the API key publicly."
  Verified false — `.env` is ignored (`.gitignore:1`) and `git ls-files --error-unmatch .env` confirms it is untracked. The key is still on local disk (see C5) and should be rotated, but it is not in the repo history.
- **Claim**: "`test_llm_client.py` hits the real Anthropic API."
  Verified false — it injects a `_FakeMessages` via `client._client = SimpleNamespace(...)` (`test_llm_client.py:16-37`).

---

## Suggested order of operations

1. **C4** — decide fixture shape, update `conftest._load` and/or fixtures so tests pass.
2. **C1, C6, C7** — close the three code-injection-adjacent holes together; they share the AST-walk fix pattern.
3. **C2/C3** — prune or implement; don't ship a type enum that half-works.
4. **C5, W4, W6** — rate limit + URL validation + localhost binding as a "hardening" PR.
5. **W1, W2, W3, W7** — validator, undo, missing prompt, snapshots as four small PRs.

No code was modified by this review.
