import { Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { EXAMPLES } from "../examples";
import { usePipelineStore, type SerializedGraph } from "../store/pipelineStore";

type Props = { open: boolean; onClose: () => void };

export default function ExamplesMenu({ open, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const loadGraph = usePipelineStore((s) => s.loadGraph);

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

  return (
    <div
      ref={ref}
      className="absolute right-0 top-full z-40 mt-1 w-80 overflow-hidden rounded-md border border-border bg-bg-panel shadow-xl animate-fade-in"
    >
      <div className="border-b border-border px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-white/50">
        Load Example
      </div>
      {EXAMPLES.map((ex) => (
        <button
          key={ex.id}
          onClick={() => {
            loadGraph(ex.graph as SerializedGraph);
            toast.success(`Loaded: ${ex.name}`);
            onClose();
          }}
          className="flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-white/5"
        >
          <Sparkles size={12} className="mt-0.5 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <div className="font-mono text-xs text-white">{ex.name}</div>
            <div className="text-[11px] leading-snug text-white/40">{ex.description}</div>
          </div>
        </button>
      ))}
    </div>
  );
}
