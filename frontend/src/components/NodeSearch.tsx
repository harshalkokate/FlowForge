import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_COLORS } from "../nodes/palette";
import { NODE_LIST } from "../nodes/registry";
import { usePipelineStore } from "../store/pipelineStore";

type Props = { open: boolean; onClose: () => void };

export default function NodeSearch({ open, onClose }: Props) {
  const addNodeAtCenter = usePipelineStore((s) => s.addNodeAtCenter);
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return NODE_LIST;
    return NODE_LIST.filter(
      (d) =>
        d.nodeType.toLowerCase().includes(needle) ||
        d.label.toLowerCase().includes(needle) ||
        d.description.toLowerCase().includes(needle) ||
        d.category.toLowerCase().includes(needle)
    );
  }, [q]);

  useEffect(() => {
    if (idx >= results.length) setIdx(Math.max(0, results.length - 1));
  }, [results.length, idx]);

  if (!open) return null;

  const pick = (i: number) => {
    const def = results[i];
    if (!def) return;
    addNodeAtCenter(def.nodeType);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-24 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-[520px] overflow-hidden rounded-lg border border-border bg-bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setIdx((i) => Math.min(results.length - 1, i + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setIdx((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(idx);
            } else if (e.key === "Escape") {
              onClose();
            }
          }}
          placeholder="Search node types…"
          className="w-full border-b border-border bg-transparent px-4 py-3 text-sm text-white placeholder-white/30 outline-none"
        />
        <div className="max-h-80 overflow-y-auto">
          {results.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-white/40">No matching nodes</div>
          )}
          {results.map((def, i) => {
            const color = CATEGORY_COLORS[def.category];
            const Icon = def.icon;
            const active = i === idx;
            return (
              <button
                key={def.nodeType}
                onMouseEnter={() => setIdx(i)}
                onClick={() => pick(i)}
                className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition ${
                  active ? "bg-accent/15" : "hover:bg-white/5"
                }`}
              >
                <Icon size={14} color={color} />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-xs text-white">{def.label}</div>
                  <div className="truncate text-[11px] text-white/40">{def.description}</div>
                </div>
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider"
                  style={{ background: `${color}22`, color }}
                >
                  {def.category}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between border-t border-border bg-bg px-3 py-1.5 text-[10px] font-mono text-white/40">
          <span>↑↓ navigate · ↵ add · esc close</span>
          <span>{results.length} result{results.length === 1 ? "" : "s"}</span>
        </div>
      </div>
    </div>
  );
}
