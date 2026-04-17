import { ClipboardCopy, Code2, Database, FileJson, Zap } from "lucide-react";
import { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { usePipelineStore } from "../store/pipelineStore";

type Props = { open: boolean; onClose: () => void };

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function sanitize(name: string): string {
  return (name || "pipeline").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "pipeline";
}

async function compileToTarget(
  graph: ReturnType<ReturnType<typeof usePipelineStore.getState>["serializeGraph"]>,
  target: "airflow" | "spark"
): Promise<{ code: string; filename: string } | null> {
  const res = await fetch("/api/compile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ graph: { ...graph, target }, options: {} }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    toast.error(`Export failed: ${err.detail ?? res.statusText}`);
    return null;
  }
  const data = (await res.json()) as { code: string; filename: string };
  return data;
}

export default function ExportMenu({ open, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const serialize = usePipelineStore((s) => s.serializeGraph);
  const compileResult = usePipelineStore((s) => s.compileResult);
  const pipelineName = usePipelineStore((s) => s.pipelineName);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    setTimeout(() => document.addEventListener("mousedown", onClick));
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const base = sanitize(pipelineName);

  const exportAirflow = async () => {
    const res = await compileToTarget(serialize(), "airflow");
    if (res) {
      download(res.filename || `${base}_dag.py`, res.code, "text/x-python");
      toast.success("Airflow DAG downloaded");
    }
    onClose();
  };
  const exportSpark = async () => {
    const res = await compileToTarget(serialize(), "spark");
    if (res) {
      download(res.filename || `${base}_spark.py`, res.code, "text/x-python");
      toast.success("PySpark job downloaded (stub)");
    }
    onClose();
  };
  const exportJson = () => {
    const g = serialize();
    download(`flowforge_${base}.json`, JSON.stringify(g, null, 2), "application/json");
    toast.success("Pipeline JSON downloaded");
    onClose();
  };
  const copyCode = async () => {
    if (!compileResult) {
      toast.error("Compile the pipeline first");
      return;
    }
    await navigator.clipboard.writeText(compileResult.code);
    toast.success("Copied generated code");
    onClose();
  };

  const items = [
    { label: "Export Airflow DAG (.py)", icon: Code2, onClick: exportAirflow },
    { label: "Export PySpark Job (.py)", icon: Zap, onClick: exportSpark },
    { label: "Export Pipeline (.json)", icon: FileJson, onClick: exportJson },
    { label: "Copy Generated Code", icon: ClipboardCopy, onClick: copyCode },
  ];

  return (
    <div
      ref={ref}
      className="absolute right-0 top-full z-40 mt-1 w-56 overflow-hidden rounded-md border border-border bg-bg-panel shadow-xl animate-fade-in"
    >
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <button
            key={it.label}
            onClick={it.onClick}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-mono text-white/80 hover:bg-white/5 hover:text-white"
          >
            <Icon size={12} className="text-white/50" />
            {it.label}
          </button>
        );
      })}
      <div className="flex items-center gap-1.5 border-t border-border px-3 py-1.5 text-[10px] font-mono text-white/30">
        <Database size={10} /> flowforge_{base}
      </div>
    </div>
  );
}
