import Editor from "@monaco-editor/react";
import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { usePipelineStore } from "../store/pipelineStore";

export default function CodePreview() {
  const result = usePipelineStore((s) => s.compileResult);
  const [copied, setCopied] = useState(false);

  const code = result?.code ?? "# Generated code will appear here after compile.";
  const filename = result?.filename ?? "pipeline.py";

  const onCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Copy failed");
    }
  };

  const onDownload = () => {
    if (!result) return;
    const blob = new Blob([result.code], { type: "text/x-python" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const stats = result?.stats;
  const elapsed = result?.elapsedMs;
  const statsLine = result
    ? `✓ Compiled${elapsed !== undefined ? ` in ${(elapsed / 1000).toFixed(2)}s` : ""}` +
      (stats
        ? ` · ${stats.nodes_compiled} nodes · ~${stats.estimated_lines} lines · ${stats.llm_calls_made} LLM call${stats.llm_calls_made === 1 ? "" : "s"}`
        : "")
    : "";

  return (
    <div className="flex h-full flex-col" key={result ? "r" : "empty"}>
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs uppercase tracking-wider text-white/50">
            Generated Code
          </span>
          {result && (
            <span className="font-mono text-[11px] text-white/40">{filename}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {result && (
            <span className="font-mono text-[11px] text-state-success animate-fade-in">
              {statsLine}
            </span>
          )}
          <button
            onClick={onCopy}
            disabled={!result}
            className="flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-mono text-white/70 hover:border-accent hover:text-white disabled:opacity-40 disabled:hover:border-border disabled:hover:text-white/70"
            title="Copy code"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            Copy
          </button>
          <button
            onClick={onDownload}
            disabled={!result}
            className="flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] font-mono text-white/70 hover:border-accent hover:text-white disabled:opacity-40 disabled:hover:border-border disabled:hover:text-white/70"
            title="Download as file"
          >
            <Download size={12} />
            Download
          </button>
        </div>
      </div>
      <div className={`min-h-0 flex-1 ${result ? "animate-slide-up" : ""}`}>
        <Editor
          theme="vs-dark"
          defaultLanguage="python"
          path={filename}
          value={code}
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontFamily: "JetBrains Mono, ui-monospace, monospace",
            fontSize: 13,
            scrollBeyondLastLine: false,
          }}
        />
      </div>
    </div>
  );
}
