import Editor from "@monaco-editor/react";
import { Loader2, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { TextField } from "../../components/fields";
import { usePipelineStore } from "../../store/pipelineStore";
import type { ConfigPanelProps } from "../types";

type Cfg = {
  input_column: string;
  output_columns: string[];
  output_types: Record<string, string>;
  instruction: string;
  model: string;
  sample_rows: number;
  batch_size: number;
  on_error: string;
};

const TYPE_CHOICES = ["string", "integer", "float", "boolean", "any"] as const;
type ColType = (typeof TYPE_CHOICES)[number];

const PLACEHOLDER =
  "Extract the customer's name, email address, and order total from this raw support ticket text. Return null for any field not found.";

// Very rough estimate: ~4 chars per token.
function estimateTokens(cfg: Cfg): number {
  const sampleChars = cfg.output_columns.join(",").length + 120;
  const promptChars = cfg.instruction.length + cfg.input_column.length + sampleChars + 400;
  return Math.ceil(promptChars / 4);
}

function useUpstreamColumnSuggestions(): string[] {
  const nodes = usePipelineStore((s) => s.nodes);
  const edges = usePipelineStore((s) => s.edges);
  const selectedId = usePipelineStore((s) => s.selectedNodeId);
  return useMemo(() => {
    if (!selectedId) return [];
    const upstreamIds = edges.filter((e) => e.target === selectedId).map((e) => e.source);
    const cols = new Set<string>();
    for (const id of upstreamIds) {
      const up = nodes.find((n) => n.id === id);
      if (!up) continue;
      const cfg = up.data.config as Record<string, unknown>;
      // LLM upstream exposes `output_columns` directly.
      if (Array.isArray(cfg.output_columns)) {
        for (const c of cfg.output_columns as unknown[]) if (typeof c === "string" && c) cols.add(c);
      }
      // transform.schema / source.postgres may have explicit `columns`.
      if (Array.isArray(cfg.columns)) {
        for (const c of cfg.columns as unknown[]) if (typeof c === "string" && c) cols.add(c);
      }
      // Source table name is a hint, not a column — skip.
    }
    return [...cols].sort();
  }, [nodes, edges, selectedId]);
}

export default function LlmTransformConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  const suggestions = useUpstreamColumnSuggestions();
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const estimate = estimateTokens(c);

  const setOutputColumns = (cols: string[]) => {
    const types: Record<string, string> = {};
    for (const name of cols) types[name] = c.output_types?.[name] ?? "string";
    onChange({ output_columns: cols, output_types: types });
  };
  const setColumnName = (i: number, name: string) => {
    const next = c.output_columns.map((x, j) => (j === i ? name : x));
    setOutputColumns(next);
  };
  const setColumnType = (name: string, type: ColType) => {
    onChange({ output_types: { ...(c.output_types ?? {}), [name]: type } });
  };

  const onPreview = async () => {
    if (!c.instruction.trim() || !c.input_column.trim() || c.output_columns.length === 0) {
      toast.error("Fill in instruction, input column, and at least one output column");
      return;
    }
    setLoading(true);
    setPreview(null);
    try {
      const res = await fetch("/api/preview-transform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction: c.instruction,
          input_column: c.input_column,
          output_columns: c.output_columns.filter(Boolean),
          sample_rows: [],
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        toast.error(`Preview failed: ${err.detail ?? res.status}`);
        return;
      }
      const data = (await res.json()) as {
        code: string;
        attempts: number;
        input_tokens: number;
        output_tokens: number;
      };
      setPreview(data.code);
      toast.success(
        `Generated in ${data.attempts} attempt${data.attempts > 1 ? "s" : ""} · ${
          data.input_tokens + data.output_tokens
        } tokens`
      );
    } catch (e) {
      toast.error(`Preview failed: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="text-[11px] uppercase tracking-wider text-white/50">Input Column</span>
        <input
          value={c.input_column}
          onChange={(e) => onChange({ input_column: e.target.value })}
          list="llm-upstream-cols"
          placeholder={suggestions[0] ?? "column name"}
          className="mt-1 w-full rounded border border-border bg-bg px-2 py-1 text-xs font-mono text-white focus:border-accent focus:outline-none"
        />
        <datalist id="llm-upstream-cols">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <span className="mt-0.5 block text-[10px] text-white/40">
          {suggestions.length > 0
            ? `Known upstream columns: ${suggestions.join(", ")}`
            : "Free-form — no upstream schema detected"}
        </span>
      </label>

      <div>
        <span className="text-[11px] uppercase tracking-wider text-white/50">Output Columns</span>
        <div className="mt-1 space-y-1">
          {c.output_columns.map((name, i) => (
            <div key={i} className="flex gap-1">
              <input
                value={name}
                onChange={(e) => setColumnName(i, e.target.value)}
                placeholder="name"
                className="flex-1 rounded border border-border bg-bg px-2 py-1 text-xs font-mono text-white focus:border-accent focus:outline-none"
              />
              <select
                value={(c.output_types?.[name] ?? "string") as ColType}
                onChange={(e) => setColumnType(name, e.target.value as ColType)}
                className="rounded border border-border bg-bg px-1 py-1 text-xs font-mono text-white focus:border-accent focus:outline-none"
              >
                {TYPE_CHOICES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setOutputColumns(c.output_columns.filter((_, j) => j !== i))}
                className="rounded border border-border px-2 text-xs text-white/60 hover:text-state-error"
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setOutputColumns([...c.output_columns, ""])}
            className="rounded border border-dashed border-border px-2 py-1 text-xs text-white/50 hover:border-accent hover:text-accent"
          >
            + add column
          </button>
        </div>
      </div>

      <TextField
        label="Instruction"
        value={c.instruction}
        onChange={(v) => onChange({ instruction: v })}
        multiline
        rows={6}
        placeholder={PLACEHOLDER}
        helper="Plain-English. Claude generates a Python function from this."
      />

      <div className="flex items-center justify-between rounded border border-border bg-bg/50 px-2 py-1.5">
        <div className="text-[10px] font-mono text-white/50">
          ~{estimate} tokens · model {c.model}
        </div>
        <button
          type="button"
          onClick={onPreview}
          disabled={loading}
          className="flex items-center gap-1 rounded bg-accent/20 px-2 py-1 text-xs font-mono text-accent hover:bg-accent/30 disabled:opacity-50"
        >
          {loading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
          Preview Function
        </button>
      </div>

      {preview !== null && (
        <div className="overflow-hidden rounded border border-border">
          <div className="flex items-center justify-between border-b border-border bg-bg/50 px-2 py-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-white/50">
              Preview
            </span>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="text-[10px] text-white/40 hover:text-white/70"
            >
              close
            </button>
          </div>
          <div style={{ height: 180 }}>
            <Editor
              theme="vs-dark"
              defaultLanguage="python"
              value={preview}
              options={{
                readOnly: true,
                minimap: { enabled: false },
                fontFamily: "JetBrains Mono, ui-monospace, monospace",
                fontSize: 12,
                scrollBeyondLastLine: false,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
