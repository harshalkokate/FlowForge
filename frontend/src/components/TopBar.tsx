import { Zap } from "lucide-react";

export default function TopBar() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-bg-panel px-4">
      <div className="flex items-center gap-3">
        <Zap className="h-5 w-5 text-accent" />
        <span className="font-mono text-sm font-semibold tracking-wide">FlowForge</span>
        <span className="text-sm text-white/60">Untitled Pipeline</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex rounded-md border border-border bg-bg p-0.5 text-xs font-mono">
          <button className="rounded bg-accent px-3 py-1 text-white">Airflow</button>
          <button className="rounded px-3 py-1 text-white/60 hover:text-white">PySpark</button>
          <button className="rounded px-3 py-1 text-white/60 hover:text-white">dbt</button>
        </div>
        <button className="rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white hover:opacity-90">
          Compile
        </button>
      </div>
    </header>
  );
}
