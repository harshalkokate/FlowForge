import {
  BookOpen,
  Check,
  FolderOpen,
  Loader2,
  MoreHorizontal,
  Play,
  Save,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAutosave, useRestorePrompt } from "../hooks/useAutosave";
import { usePipelineStore, type SerializedGraph, type Target } from "../store/pipelineStore";
import ExamplesMenu from "./ExamplesMenu";
import ExportMenu from "./ExportMenu";

const TARGETS: Target[] = ["airflow", "spark", "dbt"];
const TARGET_LABELS: Record<Target, string> = {
  airflow: "Airflow",
  spark: "PySpark",
  dbt: "dbt",
};

function sanitizeFilename(name: string): string {
  return (name || "pipeline").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "pipeline";
}

export default function TopBar() {
  const name = usePipelineStore((s) => s.pipelineName);
  const setName = usePipelineStore((s) => s.setPipelineName);
  const target = usePipelineStore((s) => s.target);
  const setTarget = usePipelineStore((s) => s.setTarget);
  const compile = usePipelineStore((s) => s.compile);
  const isCompiling = usePipelineStore((s) => s.isCompiling);
  const nodeCount = usePipelineStore((s) => s.nodes.length);
  const edgeCount = usePipelineStore((s) => s.edges.length);
  const serialize = usePipelineStore((s) => s.serializeGraph);
  const loadGraph = usePipelineStore((s) => s.loadGraph);

  const { savedLabel } = useAutosave();
  useRestorePrompt();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [examplesOpen, setExamplesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setDraft(name), [name]);
  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const commit = () => {
    const trimmed = draft.trim() || "Untitled Pipeline";
    setName(trimmed);
    setEditing(false);
  };

  const onSave = () => {
    if (nodeCount === 0) {
      toast.error("Add at least one node before saving");
      return;
    }
    const g = serialize();
    const blob = new Blob([JSON.stringify(g, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flowforge_${sanitizeFilename(name)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success("Pipeline saved");
  };

  const onLoadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SerializedGraph;
      if (!parsed?.nodes || !Array.isArray(parsed.nodes)) {
        throw new Error("Missing nodes[]");
      }
      loadGraph(parsed);
      toast.success(`Loaded: ${parsed.name}`);
    } catch (err) {
      toast.error(`Invalid pipeline file: ${(err as Error).message}`);
    }
  };

  return (
    <header className="relative flex h-14 shrink-0 items-center justify-between border-b border-border bg-bg-panel px-4">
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
        {savedLabel && (
          <span className="flex items-center gap-1 font-mono text-[10px] text-state-success animate-fade-in">
            <Check size={10} />
            {savedLabel}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onSave}
          className="flex items-center gap-1 rounded border border-border px-2 py-1 text-xs font-mono text-white/70 hover:border-accent hover:text-white"
          title="Download as JSON"
        >
          <Save size={12} />
          Save
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1 rounded border border-border px-2 py-1 text-xs font-mono text-white/70 hover:border-accent hover:text-white"
          title="Load a pipeline .json"
        >
          <FolderOpen size={12} />
          Load
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={onLoadFile}
        />
        <div className="relative">
          <button
            onClick={() => {
              setExportOpen(false);
              setExamplesOpen((o) => !o);
            }}
            className="flex items-center gap-1 rounded border border-border px-2 py-1 text-xs font-mono text-white/70 hover:border-accent hover:text-white"
          >
            <BookOpen size={12} />
            Examples
          </button>
          <ExamplesMenu open={examplesOpen} onClose={() => setExamplesOpen(false)} />
        </div>

        <div className="mx-1 h-5 w-px bg-border" />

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
        <div className="relative">
          <button
            onClick={() => {
              setExamplesOpen(false);
              setExportOpen((o) => !o);
            }}
            className="flex h-7 w-7 items-center justify-center rounded border border-border text-white/60 hover:border-accent hover:text-white"
            title="Export options"
          >
            <MoreHorizontal size={14} />
          </button>
          <ExportMenu open={exportOpen} onClose={() => setExportOpen(false)} />
        </div>
      </div>
    </header>
  );
}
