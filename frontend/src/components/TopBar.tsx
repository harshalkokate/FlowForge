import { Loader2, Play, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePipelineStore, type Target } from "../store/pipelineStore";

const TARGETS: Target[] = ["airflow", "spark", "dbt"];
const TARGET_LABELS: Record<Target, string> = {
  airflow: "Airflow",
  spark: "PySpark",
  dbt: "dbt",
};

export default function TopBar() {
  const name = usePipelineStore((s) => s.pipelineName);
  const setName = usePipelineStore((s) => s.setPipelineName);
  const target = usePipelineStore((s) => s.target);
  const setTarget = usePipelineStore((s) => s.setTarget);
  const compile = usePipelineStore((s) => s.compile);
  const isCompiling = usePipelineStore((s) => s.isCompiling);
  const nodeCount = usePipelineStore((s) => s.nodes.length);
  const edgeCount = usePipelineStore((s) => s.edges.length);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setDraft(name), [name]);
  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const commit = () => {
    const trimmed = draft.trim() || "Untitled Pipeline";
    setName(trimmed);
    setEditing(false);
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-bg-panel px-4">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded bg-accent/15 ring-1 ring-accent/30">
          <Zap className="h-4 w-4 text-accent" fill="currentColor" />
        </div>
        <span className="font-mono text-sm font-semibold tracking-wide">FlowForge</span>
        <span className="text-white/20">/</span>
        {editing ? (
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") {
                setDraft(name);
                setEditing(false);
              }
            }}
            className="rounded border border-accent bg-bg px-2 py-0.5 text-sm text-white outline-none"
          />
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="rounded px-2 py-0.5 text-sm text-white/70 hover:bg-white/5 hover:text-white"
            title="Click to rename"
          >
            {name}
          </button>
        )}
        <span
          className="rounded border border-border px-2 py-0.5 font-mono text-[10px] text-white/50"
          title="Nodes · Edges"
        >
          {nodeCount} {nodeCount === 1 ? "node" : "nodes"} · {edgeCount}{" "}
          {edgeCount === 1 ? "edge" : "edges"}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex rounded-md border border-border bg-bg p-0.5 text-xs font-mono">
          {TARGETS.map((t) => (
            <button
              key={t}
              onClick={() => setTarget(t)}
              className={`rounded px-3 py-1 transition ${
                target === t
                  ? "bg-accent text-white shadow-sm"
                  : "text-white/60 hover:text-white"
              }`}
            >
              {TARGET_LABELS[t]}
            </button>
          ))}
        </div>
        <button
          onClick={compile}
          disabled={isCompiling}
          className="flex items-center gap-1.5 rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
          title="Compile (⌘↵)"
        >
          {isCompiling ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Play size={14} fill="currentColor" />
          )}
          {isCompiling ? "Compiling…" : "Compile"}
        </button>
      </div>
    </header>
  );
}
